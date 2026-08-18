import express from 'express';
import { User } from '../models/User.js';
import { DriverProfile } from '../models/DriverProfile.js';
import { Ambulance } from '../models/Ambulance.js';
import { Emergency } from '../models/Emergency.js';
import { Hospital } from '../models/Hospital.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { getIO } from '../services/socketService.js';

const router = express.Router();

router.use(protect);
router.use(authorize('DRIVER'));

// @route   GET /api/driver/my-ambulance
// @desc    Get the ambulance details for this driver (auto-links if unassigned)
// @access  Driver
router.get('/my-ambulance', async (req, res) => {
  try {
    let ambulance = await Ambulance.findOne({ driverUserId: req.user._id });

    // Check in driver profile
    if (!ambulance) {
      const profile = await DriverProfile.findOne({ userId: req.user._id });
      if (profile?.assignedAmbulanceId) {
        ambulance = await Ambulance.findOne({ ambulanceId: profile.assignedAmbulanceId });
      }
    }

    // Auto-bind to available ambulance in database
    if (!ambulance) {
      ambulance = (await Ambulance.findOne({ driverUserId: null })) || (await Ambulance.findOne());
      if (ambulance) {
        ambulance.driverUserId = req.user._id;
        ambulance.driverName = req.user.name;
        ambulance.driverPhone = req.user.phone;
        await ambulance.save();

        await DriverProfile.findOneAndUpdate(
          { userId: req.user._id },
          { assignedAmbulanceId: ambulance.ambulanceId }
        );
      }
    }

    res.json(ambulance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/driver/online
// @desc    Driver toggles status to ONLINE (AVAILABLE for dispatch)
// @access  Driver
router.patch('/online', async (req, res) => {
  try {
    let ambulance = await Ambulance.findOne({ driverUserId: req.user._id });
    if (!ambulance) {
      ambulance = (await Ambulance.findOne({ driverUserId: null })) || (await Ambulance.findOne());
      if (ambulance) {
        ambulance.driverUserId = req.user._id;
        ambulance.driverName = req.user.name;
        ambulance.driverPhone = req.user.phone;
      }
    }

    if (!ambulance) {
      return res.status(404).json({ message: 'No ambulance assigned to this driver' });
    }

    ambulance.online = true;
    ambulance.status = 'AVAILABLE';
    ambulance.lastUpdated = new Date();
    await ambulance.save();

    try {
      getIO().emit('ambulance:status:changed', ambulance);
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({ message: 'Driver is now ONLINE and ready for emergencies', ambulance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/driver/offline
// @desc    Driver toggles status to OFFLINE
// @access  Driver
router.patch('/offline', async (req, res) => {
  try {
    let ambulance = await Ambulance.findOne({ driverUserId: req.user._id });
    if (!ambulance) {
      ambulance = await Ambulance.findOne();
    }

    if (!ambulance) {
      return res.status(404).json({ message: 'No ambulance assigned to this driver' });
    }

    ambulance.online = false;
    ambulance.status = 'OFFLINE';
    ambulance.lastUpdated = new Date();
    await ambulance.save();

    try {
      getIO().emit('ambulance:status:changed', ambulance);
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({ message: 'Driver is now OFFLINE', ambulance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/driver/location
// @desc    Update live GPS coordinates from driver app/dashboard
// @access  Driver
router.post('/location', async (req, res) => {
  try {
    const { lat, lng, speed, heading } = req.body;

    let ambulance = await Ambulance.findOne({ driverUserId: req.user._id });
    if (!ambulance) {
      ambulance = await Ambulance.findOne();
    }

    if (!ambulance) {
      return res.status(404).json({ message: 'Ambulance not found' });
    }

    ambulance.currentLocation = { lat, lng };
    ambulance.speed = speed || 0;
    ambulance.heading = heading || 0;
    ambulance.lastUpdated = new Date();
    await ambulance.save();

    try {
      getIO().emit('ambulance:location:changed', {
        ambulanceId: ambulance.ambulanceId,
        currentLocation: { lat, lng },
        speed: ambulance.speed,
        heading: ambulance.heading,
        status: ambulance.status,
      });

      if (ambulance.currentEmergencyId) {
        getIO().to(`emergency:${ambulance.currentEmergencyId}`).emit('tracking:location', {
          ambulanceId: ambulance.ambulanceId,
          currentLocation: { lat, lng },
          speed: ambulance.speed,
          heading: ambulance.heading,
          status: ambulance.status,
        });
      }
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({ success: true, location: ambulance.currentLocation });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/driver/assigned-emergency
// @desc    Get current active emergency assigned to this driver
// @access  Driver
router.get('/assigned-emergency', async (req, res) => {
  try {
    let ambulance = await Ambulance.findOne({ driverUserId: req.user._id });
    if (!ambulance) {
      const profile = await DriverProfile.findOne({ userId: req.user._id });
      if (profile?.assignedAmbulanceId) {
        ambulance = await Ambulance.findOne({ ambulanceId: profile.assignedAmbulanceId });
      }
    }

    if (!ambulance) {
      ambulance = await Ambulance.findOne();
    }

    if (!ambulance) {
      return res.json(null);
    }

    const emergency = await Emergency.findOne({
      ambulanceId: ambulance.ambulanceId,
      status: {
        $in: [
          'DISPATCHED',
          'EN_ROUTE_TO_PATIENT',
          'ARRIVED_AT_PATIENT',
          'PATIENT_PICKED_UP',
          'EN_ROUTE_TO_HOSPITAL',
          'ARRIVED_AT_HOSPITAL',
        ],
      },
    }).sort({ updatedAt: -1 });

    let hospital = null;
    if (emergency?.hospitalId) {
      hospital = await Hospital.findOne({ hospitalId: emergency.hospitalId });
    }

    res.json({ emergency, ambulance, hospital });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/driver/emergency/:id/accept
// @desc    Driver accepts emergency dispatch
// @access  Driver
router.patch('/emergency/:id/accept', async (req, res) => {
  try {
    const emergency = await Emergency.findOne({ emergencyId: req.params.id });
    if (!emergency) {
      return res.status(404).json({ message: 'Emergency not found' });
    }

    emergency.status = 'EN_ROUTE_TO_PATIENT';
    emergency.timeline.push({
      status: 'EN_ROUTE_TO_PATIENT',
      note: 'Driver accepted dispatch and is navigating to patient location',
      at: new Date(),
    });
    await emergency.save();

    const ambulance = await Ambulance.findOneAndUpdate(
      { ambulanceId: emergency.ambulanceId },
      { status: 'EN_ROUTE_TO_PATIENT', currentEmergencyId: emergency.emergencyId },
      { new: true }
    );

    try {
      getIO().to(`emergency:${emergency.emergencyId}`).emit('emergency:status:update', emergency);
      getIO().emit('dispatcher:emergency:update', emergency);
      getIO().emit('ambulance:status:changed', ambulance);
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({ message: 'Emergency accepted, navigating to patient', emergency, ambulance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/driver/emergency/:id/status
// @desc    Update trip status (ARRIVED_AT_PATIENT, PATIENT_PICKED_UP, EN_ROUTE_TO_HOSPITAL, ARRIVED_AT_HOSPITAL, COMPLETED)
// @access  Driver
router.patch('/emergency/:id/status', async (req, res) => {
  try {
    const { nextStatus, note } = req.body;
    const emergency = await Emergency.findOne({ emergencyId: req.params.id });
    if (!emergency) {
      return res.status(404).json({ message: 'Emergency not found' });
    }

    emergency.status = nextStatus;

    if (nextStatus === 'ARRIVED_AT_PATIENT') {
      emergency.arrivedPatientAt = new Date();
    } else if (nextStatus === 'PATIENT_PICKED_UP') {
      emergency.pickedUpAt = new Date();
    } else if (nextStatus === 'ARRIVED_AT_HOSPITAL') {
      emergency.arrivedHospitalAt = new Date();
    } else if (nextStatus === 'COMPLETED') {
      emergency.completedAt = new Date();
    }

    emergency.timeline.push({
      status: nextStatus,
      note: note || `Driver updated trip status to ${nextStatus}`,
      at: new Date(),
    });
    await emergency.save();

    // Update ambulance status
    let ambStatus = nextStatus;
    let currentEmergencyId = emergency.emergencyId;

    if (nextStatus === 'COMPLETED' || nextStatus === 'ARRIVED_AT_HOSPITAL') {
      ambStatus = 'AVAILABLE';
      currentEmergencyId = null;
    }

    const ambulance = await Ambulance.findOneAndUpdate(
      { ambulanceId: emergency.ambulanceId },
      { status: ambStatus, currentEmergencyId },
      { new: true }
    );

    try {
      getIO().to(`emergency:${emergency.emergencyId}`).emit('emergency:status:update', emergency);
      getIO().emit('dispatcher:emergency:update', emergency);
      getIO().emit('ambulance:status:changed', ambulance);
      if (emergency.hospitalId) {
        getIO().to(`hospital:${emergency.hospitalId}`).emit('hospital:patient:update', emergency);
      }
    } catch (e) {
      console.warn('Socket emit error:', e.message);
    }

    res.json({ message: `Status updated to ${nextStatus}`, emergency, ambulance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
