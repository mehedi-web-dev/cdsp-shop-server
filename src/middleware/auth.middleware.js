import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { getAuthCookieName } from '../utils/cookie.js';

function extractToken(req) {
  const cookieToken = req.cookies?.[getAuthCookieName()];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken.trim();
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken) {
      return bearerToken;
    }
  }

  return null;
}

/**
 * Verifies the JWT from HttpOnly cookie (or Bearer fallback) and attaches the active user to req.user.
 */
export async function protect(req, res, next) {
  const token = extractToken(req);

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
