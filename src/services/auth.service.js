import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import { AppError } from '../utils/appError.js';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('JWT_SECRET environment variable is not configured.');
    throw new AppError('Authentication service is unavailable', 500);
  }
  return secret;
}

export function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
}

/**
 * Registers a new customer account. Public registration always forces role = 'customer'.
 */
export async function registerUser({ name, email, password, phone }) {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('Email is already registered', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    phone: phone || '',
    role: 'customer',
  });

  const token = generateAccessToken(user);

  return {
    user: user.toJSON(),
    token,
  };
}

/**
 * Authenticates an active user by email and password.
 */
export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('Account is inactive', 403);
  }

  const token = generateAccessToken(user);

  return {
    user: user.toJSON(),
    token,
  };
}
