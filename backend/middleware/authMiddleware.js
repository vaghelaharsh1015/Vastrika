import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
};

// Protect routes - must be logged in
export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      if (!token) {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, no authentication token provided',
        });
      }

      const decoded = jwt.verify(token, getJwtSecret());
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'User account no longer exists',
        });
      }

      if (req.user.isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Your account has been suspended. Please contact support.',
        });
      }

      if ((decoded.tv ?? 0) !== (req.user.tokenVersion ?? 0)) {
        return res.status(401).json({
          success: false,
          message: 'Session expired or revoked. Please sign in again.',
        });
      }

      return next();
    } catch (error) {
      if (error.message.includes('JWT_SECRET')) {
        console.error('Server configuration error:', error.message);
        return res.status(500).json({
          success: false,
          message: 'Server authentication configuration error',
        });
      }
      console.error('JWT verification error:', error.message);
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed or expired',
      });
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Not authorized, no authentication token provided',
  });
};

// Optional auth - attaches user if valid token exists, proceeds regardless
export const optionalProtect = async (req, res, next) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      if (token) {
        const decoded = jwt.verify(token, getJwtSecret());
        const found = await User.findById(decoded.id).select('-password');
        if (found && !found.isBlocked && (decoded.tv ?? 0) === (found.tokenVersion ?? 0)) {
          req.user = found;
        } else {
          req.user = null;
        }
      }
    } catch {
      req.user = null;
    }
  }
  next();
};

// Admin middleware - must be admin role
export const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Access denied: Administrator privileges required',
  });
};
