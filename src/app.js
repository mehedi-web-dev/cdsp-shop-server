import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import categoryRoutes from './routes/category.routes.js';
import productRoutes from './routes/product.routes.js';
import cartRoutes from './routes/cart.routes.js';
import wishlistRoutes from './routes/wishlist.routes.js';
import orderRoutes from './routes/order.routes.js';
import adminRoutes from './routes/admin.routes.js';
import { connectDB } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { AppError } from './utils/appError.js';

const PRODUCTION_CLIENT_ORIGIN = 'https://cdsp-shop.vercel.app';
const DEV_CLIENT_ORIGIN = 'http://localhost:3000';

export function normalizeOrigin(origin) {
  if (!origin || typeof origin !== 'string') {
    return '';
  }
  return origin.trim().replace(/\/+$/, '');
}

export function getAllowedOrigins() {
  const origins = new Set([PRODUCTION_CLIENT_ORIGIN]);

  if (process.env.CLIENT_URL) {
    for (const entry of process.env.CLIENT_URL.split(',')) {
      const normalized = normalizeOrigin(entry);
      if (normalized && normalized !== '*') {
        origins.add(normalized);
      }
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.add(DEV_CLIENT_ORIGIN);
  }

  return origins;
}

const app = express();
const allowedOrigins = getAllowedOrigins();

const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }
    const normalized = normalizeOrigin(origin);
    if (allowedOrigins.has(normalized)) {
      return callback(null, true);
    }
    return callback(new AppError('CORS origin not allowed', 403));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// Security headers
app.use(helmet());

// CORS and preflight handling
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

// Cookie and body parsers
app.use(cookieParser());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// Origin check for state-changing requests (CSRF defense-in-depth)
app.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const origin = normalizeOrigin(req.headers.origin);
  if (origin && !allowedOrigins.has(origin)) {
    return next(new AppError('Forbidden: cross-origin request blocked', 403));
  }
  return next();
});

// Ensure MongoDB is connected before database-backed API routes (critical for serverless)
app.use('/api', async (req, res, next) => {
  if (req.path === '/health') {
    return next();
  }
  await connectDB();
  return next();
});

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// 404 and centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
