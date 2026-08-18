import express from 'express';
import { Emergency } from '../models/Emergency.js';
import { Ambulance } from '../models/Ambulance.js';
import { Hospital } from '../models/Hospital.js';
import { Dispatch } from '../models/Dispatch.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { recommendAmbulance, recommendHospital, calculateHaversineDistance, estimateEtaMinutes } from '../services/dispatchEngine.js';
import { getIO } from '../services/socketService.js';

const router = express.Router();

router.use(protect);
router.use(authorize('DISPATCHER', 'ADMIN'));

// @route   GET /api/dispatcher/emergencies
// @desc    Get all emergencies for dispatcher queue
// @access  Dispatcher
router.get('/emergencies', async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }

    const emergencies = await Emergency.find(filter).sort({ createdAt: -1 });

    const populated = await Promise.all(
      emergencies.map(async (em) => {
        let ambulance = null;
        let hospital = null;
        if (em.ambulanceId) {
          ambulance = await Ambulance.findOne({ ambulanceId: em.ambulanceId });
        }
        if (em.hospitalId) {
          hospital = await Hospital.findOne({ hospitalId: em.hospitalId });
        }
        return {
          ...em.toObject(),
          ambulance,
          hospital,
        };
      })
    );

    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/dispatcher/ambulances
// @desc    Get all ambulances with coordinates and live status
// @access  Dispatcher
router.get('/ambulances', async (req, res) => {
  try {
    const ambulances = await Ambulance.find().sort({ online: -1, status: 1, ambulanceId: 1 });
    res.json(ambulances);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/dispatcher/hospitals
// @desc    Get all hospitals with real-time bed / ICU statistics
// @access  Dispatcher
router.get('/hospitals', async (req, res) => {
  try {
    const hospitals = await Hospital.find().sort({ availableBeds: -1 });
    res.json(hospitals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/dispatcher/recommend
// @desc    Get system recommendation for nearest ambulance and best hospital
// @access  Dispatcher
router.post('/recommend', async (req, res) => {
  try {
    const { emergencyId } = req.body;
    const emergency = await Emergency.findOne({ emergencyId });
    if (!emergency) {
      return res.status(404).json({ message: 'Emergency not found' });
    }

    const [ambulanceRecommendation, hospitalRecommendation] = await Promise.all([
      recommendAmbulance(emergency.location),
      recommendHospital(emergency.location, emergency.emergencyType, emergency.severity),
    ]);

    res.json({
      emergency,
      recommendedAmbulance: ambulanceRecommendation?.ambulance || null,
      ambulanceDistanceKm: ambulanceRecommendation?.distanceKm || 0,
      ambulanceEtaMinutes: ambulanceRecommendation?.etaMinutes || 5,
      recommendedHospital: hospitalRecommendation?.hospital || null,
      hospitalDistanceKm: hospitalRecommendation?.distanceKm || 0,
      hospitalEtaMinutes: hospitalRecommendation?.etaMinutes || 8,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/dispatcher/assign
// @desc    Dispatcher assigns ambulance and hospital to emergency
// @access  Dispatcher
router.post('/assign', async (req, res) => {
  try {
    const { emergencyId, ambulanceId, hospitalId, overrideReason } = req.body;

    const emergency = await Emergency.findOne({ emergencyId });
    if (!emergency) {
      return res.status(404).json({ message: 'Emergency not found' });
    }

    // Determine target ambulance
    let targetAmbulanceId = ambulanceId;
    if (!targetAmbulanceId) {
      const rec = await recommendAmbulance(emergency.location);
      if (!rec) {
        return res.status(400).json({ message: 'No available ambulances found currently online' });
      }
      targetAmbulanceId = rec.ambulance.ambulanceId;
    }

    // Determine target hospital
    let targetHospitalId = hospitalId;
    if (!targetHospitalId) {
      const recHosp = await recommendHospital(emergency.location, emergency.emergencyType, emergency.severity);
      targetHospitalId = recHosp?.hospital?.hospitalId || 'hosp-kvp-001';
    }

    const ambulance = await Ambulance.findOne({ ambulanceId: targetAmbulanceId });
    if (!ambulance) {
      return res.status(404).json({ message: 'Ambulance not found' });
    }

    const distanceKm = calculateHaversineDistance(
      emergency.location.lat,
      emergency.location.lng,
      ambulance.currentLocation.lat,
      ambulance.currentLocation.lng
    );
    const etaMinutes = estimateEtaMinutes(distanceKm);

    // Update emergency
    emergency.ambulanceId = targetAmbulanceId;
    emergency.hospitalId = targetHospitalId;
    emergency.dispatcherId = req.user._id;
    emergency.status = 'DISPATCHED';
    emergency.dispatchedAt = new Date();
    emergency.timeline.push({
      status: 'DISPATCHED',
      note: `Dispatcher assigned ambulance ${targetAmbulanceId} (${ambulance.name} / ${ambulance.driverName || 'Driver'}) and hospital ${targetHospitalId}`,
      at: new Date(),
    });
    await emergency.save();

    // Update ambulance
    ambulance.status = 'ASSIGNED';
    ambulance.currentEmergencyId = emergency.emergencyId;
    ambulance.lastUpdated = new Date();
    await ambulance.save();

    // Record audit dispatch log
    await Dispatch.create({
      emergencyId: emergency.emergencyId,
      recommendedAmbulanceId: targetAmbulanceId,
      assignedAmbulanceId: targetAmbulanceId,
      dispatcherId: req.user._id,
      recommendedHospitalId: targetHospitalId,
      selectedHospitalId: targetHospitalId,
      overrideReason: overrideReason || '',
      calculatedDistanceKm: distanceKm,
      estimatedEtaMinutes: etaMinutes,
    });

    // Real-time broadcasts across all rooms and driver channels
    try {
      getIO().emit('driver:emergency:assigned', {
        ambulanceId: targetAmbulanceId,
        emergency,
      });
      getIO().to(`emergency:${emergency.emergencyId}`).emit('emergency:status:update', emergency);
      getIO().emit('dispatcher:emergency:update', emergency);
      getIO().emit('ambulance:status:changed', ambulance);
      getIO().to(`hospital:${targetHospitalId}`).emit('hospital:incoming:new', emergency);
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({
      message: `Ambulance ${targetAmbulanceId} (${ambulance.driverName || ambulance.name}) dispatched successfully`,
      emergency,
      ambulance,
      etaMinutes,
      distanceKm,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
