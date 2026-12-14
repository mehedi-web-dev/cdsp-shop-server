import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import { AppError } from '../utils/appError.js';

/**
 * Verifies the Bearer JWT access token and attaches the active user to req.user.
 */
export async function protect(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication required', 401);
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('JWT_SECRET environment variable is not configured.');
    throw new AppError('Authentication service is unavailable', 500);
  }

  const decoded = jwt.verify(token, secret);
  const user = await User.findById(decoded.sub);

  if (!user || !user.isActive) {
    throw new AppError('Invalid or inactive user account', 401);
  }

  req.user = user.toJSON();
  next();
}

/**
 * Restricts access to users whose role is included in the allowed roles list.
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      throw new AppError('Forbidden: insufficient permissions', 403);
    }
    next();
  };
}
