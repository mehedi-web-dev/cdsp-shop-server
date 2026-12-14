import { registerSchema, loginSchema } from '../validators/auth.validator.js';
import { registerUser, loginUser } from '../services/auth.service.js';

export async function register(req, res) {
  const payload = registerSchema.parse(req.body ?? {});
  const result = await registerUser(payload);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: result,
  });
}

export async function login(req, res) {
  const payload = loginSchema.parse(req.body ?? {});
  const result = await loginUser(payload);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: result,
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
