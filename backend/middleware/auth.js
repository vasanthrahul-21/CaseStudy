import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_emergency_jwt_key_2026_gov_deloitte_secure');

      req.user = await User.findById(decoded.id).select('-passwordHash');

      if (!req.user) {
        return res.status(401).json({ message: 'User not found for this token' });
      }

      // Check account status - only VERIFIED or ADMIN can access protected operations
      if (req.user.status !== 'VERIFIED' && req.user.role !== 'ADMIN') {
        return res.status(403).json({
          message: `Your account is currently ${req.user.status}. Access denied until verified by Super Admin.`,
          status: req.user.status,
          rejectionReason: req.user.rejectionReason,
        });
      }

      next();
    } catch (error) {
      console.error('JWT verification error:', error.message);
      return res.status(401).json({ message: 'Not authorized, token failed or expired' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};
