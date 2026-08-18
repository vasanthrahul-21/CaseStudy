import express from 'express';
import { User } from '../models/User.js';
import { DriverProfile } from '../models/DriverProfile.js';
import { HospitalStaff } from '../models/HospitalStaff.js';
import { Ambulance } from '../models/Ambulance.js';
import { Hospital } from '../models/Hospital.js';
import { Emergency } from '../models/Emergency.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';

const router = express.Router();

// Apply auth and ADMIN role to all admin endpoints
router.use(protect);
router.use(authorize('ADMIN'));

// @route   GET /api/admin/pending-users
// @desc    Get all pending users with their respective profiles & documents
// @access  Super Admin
router.get('/pending-users', async (req, res) => {
  try {
    const pendingUsers = await User.find({ status: 'PENDING' }).sort({ createdAt: -1 });

    const populatedUsers = await Promise.all(
      pendingUsers.map(async (user) => {
        let profile = null;
        let hospital = null;

        if (user.role === 'DRIVER') {
          profile = await DriverProfile.findOne({ userId: user._id });
        } else if (user.role === 'HOSPITAL_STAFF') {
          profile = await HospitalStaff.findOne({ userId: user._id });
          if (profile?.hospitalId) {
            hospital = await Hospital.findOne({ hospitalId: profile.hospitalId });
          }
        }

        return {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt,
          profile,
          hospital,
        };
      })
    );

    res.json(populatedUsers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/admin/users/:id/approve
// @desc    Approve a pending user registration
// @access  Super Admin
router.patch('/users/:id/approve', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.status = 'VERIFIED';
    user.verifiedAt = new Date();
    user.verifiedBy = req.user._id;
    user.rejectionReason = null;
    await user.save();

    // If driver, assign an ambulance if none assigned
    if (user.role === 'DRIVER') {
      const driverProf = await DriverProfile.findOne({ userId: user._id });
      if (driverProf) {
        // Link to first available ambulance or default
        const unassignedAmbulance = await Ambulance.findOne({ driverUserId: null });
        if (unassignedAmbulance) {
          unassignedAmbulance.driverUserId = user._id;
          unassignedAmbulance.driverName = user.name;
          unassignedAmbulance.driverPhone = user.phone;
          await unassignedAmbulance.save();

          driverProf.assignedAmbulanceId = unassignedAmbulance.ambulanceId;
          await driverProf.save();
        }
      }
    }

    res.json({
      message: `User ${user.name} (${user.role}) has been VERIFIED successfully`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        verifiedAt: user.verifiedAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/admin/users/:id/reject
// @desc    Reject a pending user registration
// @access  Super Admin
router.patch('/users/:id/reject', async (req, res) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.status = 'REJECTED';
    user.rejectionReason = reason || 'Document verification failed or invalid professional credentials';
    await user.save();

    res.json({
      message: `User ${user.name} has been REJECTED`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        rejectionReason: user.rejectionReason,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/admin/stats
// @desc    Get system-wide overview statistics
// @access  Super Admin
router.get('/stats', async (req, res) => {
  try {
    const [
      totalUsers,
      pendingCount,
      verifiedCount,
      driverCount,
      staffCount,
      ambulancesCount,
      onlineAmbulancesCount,
      hospitalsCount,
      activeEmergenciesCount,
      totalEmergenciesCount,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: 'PENDING' }),
      User.countDocuments({ status: 'VERIFIED' }),
      User.countDocuments({ role: 'DRIVER' }),
      User.countDocuments({ role: 'HOSPITAL_STAFF' }),
      Ambulance.countDocuments(),
      Ambulance.countDocuments({ online: true }),
      Hospital.countDocuments(),
      Emergency.countDocuments({ status: { $in: ['PENDING', 'DISPATCHED', 'EN_ROUTE_TO_PATIENT', 'ARRIVED_AT_PATIENT', 'PATIENT_PICKED_UP', 'EN_ROUTE_TO_HOSPITAL', 'ARRIVED_AT_HOSPITAL', 'UNDER_TREATMENT'] } }),
      Emergency.countDocuments(),
    ]);

    res.json({
      totalUsers,
      pendingCount,
      verifiedCount,
      driverCount,
      staffCount,
      ambulancesCount,
      onlineAmbulancesCount,
      hospitalsCount,
      activeEmergenciesCount,
      totalEmergenciesCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users list
// @access  Super Admin
router.get('/users', async (req, res) => {
  try {
    const { role, status } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;

    const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
