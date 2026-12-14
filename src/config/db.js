import mongoose from 'mongoose';
import { AppError } from '../utils/appError.js';

const globalCache = globalThis.__mongooseCache || {
  conn: null,
  promise: null,
};
globalThis.__mongooseCache = globalCache;

/**
 * Connects to MongoDB using Mongoose with connection reuse for serverless environments.
 */
export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    globalCache.conn = mongoose.connection;
    return globalCache.conn;
  }

  const mongoUri = process.env.MONGODB_URI?.trim();
  if (!mongoUri) {
    if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
      throw new AppError('Database connection is not configured', 503);
    }
    console.warn('MONGODB_URI is not set. Skipping MongoDB connection.');
    return null;
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
      })
      .then((mongooseInstance) => {
        console.log(`MongoDB connected: ${mongooseInstance.connection.host}`);
        return mongooseInstance.connection;
      })
      .catch((error) => {
        globalCache.promise = null;
        console.error(`MongoDB connection error: ${error.message}`);
        throw new AppError('Database connection failed', 503);
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}
