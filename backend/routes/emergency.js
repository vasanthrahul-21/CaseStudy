import express from 'express';
import { Emergency } from '../models/Emergency.js';
import { Ambulance } from '../models/Ambulance.js';
import { Hospital } from '../models/Hospital.js';
import { recommendAmbulance, recommendHospital, calculateHaversineDistance, estimateEtaMinutes } from '../services/dispatchEngine.js';
import { getIO } from '../services/socketService.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   POST /api/emergency/create
// @desc    Create a new emergency SOS request (Public/Patient)
// @access  Public
router.post('/create', async (req, res) => {
  try {
    const {
      patientName,
      patientPhone,
      patientAge,
      patientGender,
      emergencyType,
      severity,
      description,
      location,
    } = req.body;

    if (!location || location.lat === undefined || location.lng === undefined) {
      return res.status(400).json({ message: 'Emergency location (lat, lng) is required' });
    }

    const emergencyId = `EMG-${Date.now().toString().slice(-6)}`;

    // System recommends nearest available ambulance and optimal hospital
    const [ambRec, hospRec] = await Promise.all([
      recommendAmbulance(location, emergencyType === 'cardiac' ? 'CARDIAC' : emergencyType === 'trauma' ? 'ADVANCED' : null),
      recommendHospital(location, emergencyType, severity || 'CRITICAL'),
    ]);

    const emergency = await Emergency.create({
      emergencyId,
      patientName: patientName || 'Emergency Patient',
      patientPhone: patientPhone || '+91-98765-43210',
      patientAge: patientAge || 35,
      patientGender: patientGender || 'male',
      emergencyType: emergencyType || 'general',
      severity: severity || 'CRITICAL',
      description: description || 'Immediate assistance requested',
      location: {
        lat: location.lat,
        lng: location.lng,
        address: location.address || `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}, Kovilpatti`,
      },
      ambulanceId: null, // Awaiting dispatcher confirmation
      hospitalId: hospRec?.hospital?.hospitalId || null,
      status: 'PENDING',
      timeline: [
        {
          status: 'PENDING',
          note: 'Emergency SOS initiated by caller. Dispatch center alerted.',
          at: new Date(),
        },
      ],
    });

    // Notify all dispatchers in real-time
    try {
      getIO().emit('dispatcher:emergency:new', {
        emergency,
        recommendedAmbulance: ambRec?.ambulance || null,
        distanceKm: ambRec?.distanceKm || 0,
        etaMinutes: ambRec?.etaMinutes || 5,
      });
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.status(201).json({
      message: 'Emergency SOS created successfully. Dispatch center is assigning nearest ambulance.',
      emergency,
      recommendedAmbulance: ambRec?.ambulance || null,
      ambulanceEtaMinutes: ambRec?.etaMinutes || 5,
      recommendedHospital: hospRec?.hospital || null,
    });
  } catch (error) {
    console.error('Error creating emergency:', error);
    res.status(500).json({ message: error.message || 'Server error creating emergency SOS' });
  }
});

// @route   GET /api/emergency/:id/track
// @desc    Get live tracking data for an emergency (Public tracking link)
// @access  Public
router.get('/:id/track', async (req, res) => {
  try {
    const emergency = await Emergency.findOne({ emergencyId: req.params.id });
    if (!emergency) {
      return res.status(404).json({ message: 'Emergency case not found' });
    }

    let ambulance = null;
    let hospital = null;
    let distanceKm = 0;
    let etaMinutes = 0;

    if (emergency.ambulanceId) {
      ambulance = await Ambulance.findOne({ ambulanceId: emergency.ambulanceId });
      if (ambulance && emergency.location) {
        distanceKm = calculateHaversineDistance(
          ambulance.currentLocation.lat,
          ambulance.currentLocation.lng,
          emergency.location.lat,
          emergency.location.lng
        );
        etaMinutes = estimateEtaMinutes(distanceKm);
      }
    }

    if (emergency.hospitalId) {
      hospital = await Hospital.findOne({ hospitalId: emergency.hospitalId });
    }

    res.json({
      emergency,
      ambulance,
      hospital,
      distanceKm,
      etaMinutes,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
