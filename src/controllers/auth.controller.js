import { registerSchema, loginSchema } from '../validators/auth.validator.js';
import { registerUser, loginUser } from '../services/auth.service.js';
import { setAuthCookie, clearAuthCookie } from '../utils/cookie.js';

export async function register(req, res) {
  const payload = registerSchema.parse(req.body ?? {});
  const { user, token } = await registerUser(payload);

  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: { user },
  });
}

export async function login(req, res) {
  const payload = loginSchema.parse(req.body ?? {});
  const { user, token } = await loginUser(payload);

  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: { user },
  });
}

export async function logout(req, res) {
  clearAuthCookie(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}

export async function getMe(req, res) {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
}
