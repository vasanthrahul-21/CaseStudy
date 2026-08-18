import express from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { DriverProfile } from '../models/DriverProfile.js';
import { HospitalStaff } from '../models/HospitalStaff.js';
import { Hospital } from '../models/Hospital.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'super_secret_emergency_jwt_key_2026_gov_deloitte_secure', {
    expiresIn: '30d',
  });
};

// @route   POST /api/auth/register
// @desc    Register a new user (Patient, Driver, Hospital Staff, Dispatcher) with real document upload
// @access  Public
router.post('/register', upload.any(), async (req, res) => {
  try {
    const body = req.body || {};
    const name = body.name?.trim();
    const email = body.email?.trim();
    const phone = body.phone?.trim() || '+91-98421-00000';
    const password = body.password;
    const role = body.role || 'PATIENT';

    // Driver specific
    const driverId = body.driverId?.trim();
    const licenseNumber = body.licenseNumber?.trim();
    const organization = body.organization?.trim();
    const experienceYears = body.experienceYears;

    // Hospital Staff specific
    const hospitalId = body.hospitalId?.trim();
    const employeeId = body.employeeId?.trim();
    const staffRole = body.staffRole?.trim();
    const department = body.department?.trim();
    const professionalId = body.professionalId?.trim();

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Full name, email address, and password are required',
        received: { name: !!name, email: !!email, password: !!password, keys: Object.keys(body) },
      });
    }

    const emailNormalized = String(email).toLowerCase();

    // Check if user already exists
    const userExists = await User.findOne({ email: emailNormalized });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email address' });
    }

    const passwordHash = await User.hashPassword(password);

    // Patients are auto-verified; All professional accounts are PENDING admin verification
    const status = role === 'PATIENT' ? 'VERIFIED' : 'PENDING';

    const user = await User.create({
      name,
      email: emailNormalized,
      phone,
      passwordHash,
      role,
      status,
      verifiedAt: status === 'VERIFIED' ? new Date() : null,
    });

    // Process real uploaded files from Multer
    let processedDocuments = [];

    if (req.files && req.files.length > 0) {
      processedDocuments = req.files.map((file) => {
        let docType = 'IDENTITY_PROOF';
        if (file.fieldname === 'licenseProof') docType = 'DRIVING_LICENSE';
        else if (file.fieldname === 'employeeProof') docType = 'EMPLOYEE_PROOF';
        else if (file.fieldname === 'credentialProof') docType = 'PROFESSIONAL_CREDENTIAL';

        return {
          docType,
          docName: file.originalname || 'Uploaded Document',
          docUrl: `/uploads/${file.filename}`,
          uploadedAt: new Date(),
        };
      });
    }

    // If no real files were uploaded, provide safe default references
    if (processedDocuments.length === 0) {
      if (role === 'DRIVER') {
        processedDocuments = [
          {
            docType: 'DRIVING_LICENSE',
            docName: 'Commercial Heavy Vehicle Driver License',
            docUrl: '/uploads/sample-license.pdf',
          },
          {
            docType: 'IDENTITY_PROOF',
            docName: 'Government Aadhaar / ID Card',
            docUrl: '/uploads/sample-id.pdf',
          },
        ];
      } else if (role === 'HOSPITAL_STAFF') {
        processedDocuments = [
          {
            docType: 'EMPLOYEE_PROOF',
            docName: 'Hospital ID / Employment Proof',
            docUrl: '/uploads/sample-employee.pdf',
          },
          {
            docType: 'PROFESSIONAL_CREDENTIAL',
            docName: 'Medical / Nursing Registration Proof',
            docUrl: '/uploads/sample-cert.pdf',
          },
        ];
      }
    }

    // Create role-specific profile document
    if (role === 'DRIVER') {
      await DriverProfile.create({
        userId: user._id,
        driverId: driverId || `DRV-${Date.now().toString().slice(-4)}`,
        organization: organization || 'Tamil Nadu 108 Emergency Ambulance Services',
        licenseNumber: licenseNumber || 'TN-69-DL-2024-001',
        experienceYears: Number(experienceYears) || 3,
        documents: processedDocuments,
      });
    } else if (role === 'HOSPITAL_STAFF') {
      let targetHospitalId = hospitalId;
      if (!targetHospitalId) {
        const firstHospital = await Hospital.findOne();
        targetHospitalId = firstHospital?.hospitalId || 'hosp-kvp-001';
      }

      await HospitalStaff.create({
        userId: user._id,
        hospitalId: targetHospitalId,
        employeeId: employeeId || `EMP-${Date.now().toString().slice(-4)}`,
        staffRole: staffRole || 'EMERGENCY_COORDINATOR',
        department: department || 'Emergency & Trauma Care',
        professionalId: professionalId || `MED-REG-${Date.now().toString().slice(-6)}`,
        documents: processedDocuments,
      });
    }

    if (status === 'VERIFIED') {
      const token = generateToken(user._id);
      return res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        token,
        message: 'Account created and verified successfully',
      });
    } else {
      return res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        message: 'Registration submitted successfully! Your account is currently PENDING Super Admin verification.',
      });
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: error.message || 'Server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get JWT token (enforces VERIFIED status)
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const email = req.body?.email?.trim();
    const password = req.body?.password;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Enforce Admin Verification: If not VERIFIED and not ADMIN, block login with descriptive status
    if (user.status !== 'VERIFIED' && user.role !== 'ADMIN') {
      if (user.status === 'PENDING') {
        return res.status(403).json({
          status: 'PENDING',
          message: 'Your registration is awaiting Super Admin verification. Please check back shortly.',
          user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
          },
        });
      }

      if (user.status === 'REJECTED') {
        return res.status(403).json({
          status: 'REJECTED',
          message: `Your registration was rejected by the administrator. Reason: ${user.rejectionReason || 'Document verification failed'}`,
          rejectionReason: user.rejectionReason,
        });
      }

      if (user.status === 'SUSPENDED') {
        return res.status(403).json({
          status: 'SUSPENDED',
          message: 'Your account has been suspended by the administrator. Please contact emergency services administration.',
        });
      }
    }

    // Load role profile details
    let roleProfile = null;
    if (user.role === 'DRIVER') {
      roleProfile = await DriverProfile.findOne({ userId: user._id });
    } else if (user.role === 'HOSPITAL_STAFF') {
      roleProfile = await HospitalStaff.findOne({ userId: user._id });
    }

    const token = generateToken(user._id);

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      profile: roleProfile,
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: error.message || 'Server error during login' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    let roleProfile = null;
    if (req.user.role === 'DRIVER') {
      roleProfile = await DriverProfile.findOne({ userId: req.user._id });
    } else if (req.user.role === 'HOSPITAL_STAFF') {
      roleProfile = await HospitalStaff.findOne({ userId: req.user._id });
    }

    res.json({
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      role: req.user.role,
      status: req.user.status,
      profile: roleProfile,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/auth/hospitals-list
// @desc    Get list of hospitals for registration dropdown
// @access  Public
router.get('/hospitals-list', async (req, res) => {
  try {
    const hospitals = await Hospital.find({}, 'hospitalId name address');
    res.json(hospitals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
