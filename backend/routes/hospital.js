import express from 'express';
import { Hospital } from '../models/Hospital.js';
import { HospitalStaff } from '../models/HospitalStaff.js';
import { Emergency } from '../models/Emergency.js';
import { Ambulance } from '../models/Ambulance.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { recommendHospital } from '../services/dispatchEngine.js';
import { getIO } from '../services/socketService.js';

const router = express.Router();

router.use(protect);
router.use(authorize('HOSPITAL_STAFF', 'ADMIN'));

// Helper to get hospitalId for the logged-in staff
const getStaffHospitalId = async (user) => {
  if (user.role === 'ADMIN') return null; // Admin can specify in params/query
  const staff = await HospitalStaff.findOne({ userId: user._id });
  return staff ? staff.hospitalId : null;
};

// @route   GET /api/hospital/my-hospital
// @desc    Get the assigned hospital and current resource status
// @access  Hospital Staff
router.get('/my-hospital', async (req, res) => {
  try {
    let hospitalId = await getStaffHospitalId(req.user);
    if (!hospitalId && req.query.hospitalId) {
      hospitalId = req.query.hospitalId;
    }

    if (!hospitalId) {
      // Default to first hospital for demo
      const firstHospital = await Hospital.findOne();
      return res.json(firstHospital);
    }

    const hospital = await Hospital.findOne({ hospitalId });
    if (!hospital) {
      return res.status(404).json({ message: 'Assigned hospital not found' });
    }

    res.json(hospital);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/hospital/resources
// @desc    Update ICU beds, general beds, emergency rooms, ventilators
// @access  Hospital Staff
router.patch('/resources', async (req, res) => {
  try {
    let hospitalId = await getStaffHospitalId(req.user);
    if (!hospitalId && req.body.hospitalId) {
      hospitalId = req.body.hospitalId;
    }

    const { icu, generalBeds, emergencyRooms, ventilators, status } = req.body;

    const hospital = await Hospital.findOne({ hospitalId });
    if (!hospital) {
      return res.status(404).json({ message: 'Hospital not found' });
    }

    if (icu) {
      if (icu.total !== undefined) hospital.icu.total = icu.total;
      if (icu.available !== undefined) hospital.icu.available = icu.available;
    }

    if (generalBeds) {
      if (generalBeds.total !== undefined) hospital.generalBeds.total = generalBeds.total;
      if (generalBeds.available !== undefined) hospital.generalBeds.available = generalBeds.available;
    }

    if (emergencyRooms) {
      if (emergencyRooms.total !== undefined) hospital.emergencyRooms.total = emergencyRooms.total;
      if (emergencyRooms.available !== undefined) hospital.emergencyRooms.available = emergencyRooms.available;
    }

    if (ventilators) {
      if (ventilators.total !== undefined) hospital.ventilators.total = ventilators.total;
      if (ventilators.available !== undefined) hospital.ventilators.available = ventilators.available;
    }

    if (status) hospital.status = status;

    // Recalculate total available beds
    hospital.availableBeds = (hospital.generalBeds?.available || 0) + (hospital.icu?.available || 0);
    hospital.totalBeds = (hospital.generalBeds?.total || 0) + (hospital.icu?.total || 0);

    await hospital.save();

    try {
      getIO().emit('hospital:resource:update', hospital);
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({ message: 'Hospital resources updated successfully', hospital });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/hospital/incoming
// @desc    Get all incoming & active emergency patients for this hospital
// @access  Hospital Staff
router.get('/incoming', async (req, res) => {
  try {
    let hospitalId = await getStaffHospitalId(req.user);
    if (!hospitalId && req.query.hospitalId) {
      hospitalId = req.query.hospitalId;
    }

    const filter = {
      status: { $in: ['DISPATCHED', 'EN_ROUTE_TO_PATIENT', 'ARRIVED_AT_PATIENT', 'PATIENT_PICKED_UP', 'EN_ROUTE_TO_HOSPITAL', 'ARRIVED_AT_HOSPITAL', 'UNDER_TREATMENT', 'ADMITTED_ICU', 'ADMITTED_GENERAL_WARD'] },
    };

    if (hospitalId) {
      filter.hospitalId = hospitalId;
    }

    const emergencies = await Emergency.find(filter).sort({ updatedAt: -1 });

    // Populate ambulance data
    const populated = await Promise.all(
      emergencies.map(async (em) => {
        let ambulance = null;
        if (em.ambulanceId) {
          ambulance = await Ambulance.findOne({ ambulanceId: em.ambulanceId });
        }
        return {
          ...em.toObject(),
          ambulance,
        };
      })
    );

    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/hospital/emergency/:id/accept
// @desc    Hospital staff accepts incoming patient and reserves bed
// @access  Hospital Staff
router.patch('/emergency/:id/accept', async (req, res) => {
  try {
    const emergency = await Emergency.findOne({ emergencyId: req.params.id });
    if (!emergency) {
      return res.status(404).json({ message: 'Emergency not found' });
    }

    emergency.hospitalResponse = 'ACCEPTED';
    emergency.timeline.push({
      status: emergency.status,
      note: `Hospital staff accepted patient handover. Bed & Emergency team reserved.`,
      at: new Date(),
    });
    await emergency.save();

    // Auto-reserve bed: decrement available bed
    const hospital = await Hospital.findOne({ hospitalId: emergency.hospitalId });
    if (hospital) {
      if (emergency.severity === 'CRITICAL' && hospital.icu.available > 0) {
        hospital.icu.available = Math.max(0, hospital.icu.available - 1);
      } else if (hospital.generalBeds.available > 0) {
        hospital.generalBeds.available = Math.max(0, hospital.generalBeds.available - 1);
      }
      hospital.availableBeds = hospital.icu.available + hospital.generalBeds.available;
      await hospital.save();
    }

    try {
      getIO().to(`emergency:${emergency.emergencyId}`).emit('emergency:status:update', emergency);
      getIO().emit('dispatcher:emergency:update', emergency);
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({ message: 'Patient accepted by hospital team', emergency });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/hospital/emergency/:id/reject
// @desc    Hospital rejects due to no capacity -> re-routes to next best hospital
// @access  Hospital Staff
router.patch('/emergency/:id/reject', async (req, res) => {
  try {
    const emergency = await Emergency.findOne({ emergencyId: req.params.id });
    if (!emergency) {
      return res.status(404).json({ message: 'Emergency not found' });
    }

    const previousHospitalId = emergency.hospitalId;

    // Find next suitable hospital excluding the current one
    const recommendation = await recommendHospital(emergency.location, emergency.emergencyType, emergency.severity);

    let nextHospitalId = recommendation?.hospital?.hospitalId || 'hosp-kvp-001';
    if (nextHospitalId === previousHospitalId) {
      const fallback = await Hospital.findOne({ hospitalId: { $ne: previousHospitalId } });
      if (fallback) nextHospitalId = fallback.hospitalId;
    }

    emergency.hospitalId = nextHospitalId;
    emergency.hospitalResponse = 'AWAITING';
    emergency.timeline.push({
      status: emergency.status,
      note: `Hospital ${previousHospitalId} had NO CAPACITY. Re-routed to hospital ${nextHospitalId}.`,
      at: new Date(),
    });
    await emergency.save();

    try {
      getIO().to(`emergency:${emergency.emergencyId}`).emit('emergency:status:update', emergency);
      getIO().emit('dispatcher:emergency:update', emergency);
      getIO().to(`hospital:${nextHospitalId}`).emit('hospital:incoming:new', emergency);
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({
      message: `Emergency rejected due to capacity limits. Successfully re-routed to hospital ${nextHospitalId}`,
      emergency,
      newHospitalId: nextHospitalId,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/hospital/patient/:id/status
// @desc    Update patient treatment stage (UNDER_TREATMENT, ADMITTED_ICU, ADMITTED_GENERAL_WARD, DISCHARGED)
// @access  Hospital Staff
router.patch('/patient/:id/status', async (req, res) => {
  try {
    const { nextStatus, note } = req.body;
    const emergency = await Emergency.findOne({ emergencyId: req.params.id });
    if (!emergency) {
      return res.status(404).json({ message: 'Emergency not found' });
    }

    const prevStatus = emergency.status;
    emergency.status = nextStatus;

    if (nextStatus === 'UNDER_TREATMENT') {
      emergency.treatmentStartedAt = new Date();
    } else if (nextStatus === 'DISCHARGED') {
      emergency.completedAt = new Date();
    }

    emergency.timeline.push({
      status: nextStatus,
      note: note || `Hospital staff updated patient status to ${nextStatus}`,
      at: new Date(),
    });
    await emergency.save();

    // Bed resource updates based on status transitions
    const hospital = await Hospital.findOne({ hospitalId: emergency.hospitalId });
    if (hospital) {
      if (nextStatus === 'ADMITTED_ICU' && prevStatus !== 'ADMITTED_ICU') {
        hospital.icu.available = Math.max(0, hospital.icu.available - 1);
        if (prevStatus === 'ADMITTED_GENERAL_WARD') {
          hospital.generalBeds.available = Math.min(hospital.generalBeds.total, hospital.generalBeds.available + 1);
        }
      } else if (nextStatus === 'ADMITTED_GENERAL_WARD') {
        if (prevStatus === 'ADMITTED_ICU') {
          hospital.icu.available = Math.min(hospital.icu.total, hospital.icu.available + 1);
        }
      } else if (nextStatus === 'DISCHARGED') {
        if (prevStatus === 'ADMITTED_ICU') {
          hospital.icu.available = Math.min(hospital.icu.total, hospital.icu.available + 1);
        } else {
          hospital.generalBeds.available = Math.min(hospital.generalBeds.total, hospital.generalBeds.available + 1);
        }
      }
      hospital.availableBeds = hospital.icu.available + hospital.generalBeds.available;
      await hospital.save();
    }

    try {
      getIO().to(`emergency:${emergency.emergencyId}`).emit('emergency:status:update', emergency);
      getIO().emit('dispatcher:emergency:update', emergency);
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({ message: `Patient clinical stage updated to ${nextStatus}`, emergency });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
