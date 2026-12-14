import mongoose from 'mongoose';
import { AppError } from './appError.js';

/**
 * Converts text into a URL-friendly lowercase slug.
 */
export function generateSlug(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Escapes special regular expression characters in user search input.
 */
export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Validates that a string is a valid MongoDB ObjectId.
 */
export function assertValidObjectId(id, label = 'resource') {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(`Invalid ${label} ID`, 400);
  }
}
