import path from 'node:path';
import { AppError } from '../utils/appError.js';
import { isValidImageBuffer } from '../middleware/upload.middleware.js';

const DEFAULT_IMGBB_URL = 'https://api.imgbb.com/1/upload';
const UPLOAD_TIMEOUT_MS = 30000;

/**
 * Validates image file presence and binary signature, then uploads it to ImgBB.
 */
export async function uploadImageToImgBB(file) {
  if (!file) {
    throw new AppError('Image file is required', 400);
  }

  if (!isValidImageBuffer(file.buffer)) {
    throw new AppError(
      'Invalid image file content. File does not match a supported image format.',
      400
    );
  }

  const apiKey = process.env.IMGBB_API_KEY;
  if (!apiKey) {
    console.error('IMGBB_API_KEY environment variable is not configured.');
    throw new AppError('Image upload service is not configured', 500);
  }

  const uploadUrl = process.env.IMGBB_UPLOAD_URL || DEFAULT_IMGBB_URL;
  const baseName = path
    .parse(file.originalname || 'image')
    .name.replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 60);

  const formData = new FormData();
  formData.append('key', apiKey);
  formData.append('image', file.buffer.toString('base64'));
  if (baseName) {
    formData.append('name', baseName);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new AppError('Image upload timed out', 504);
    }
    throw new AppError('Failed to connect to image upload provider', 502);
  } finally {
    clearTimeout(timeout);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError('Invalid response from image upload provider', 502);
  }

  if (!response.ok || !payload?.success || !payload?.data?.url) {
    throw new AppError('Image upload provider rejected the upload', 502);
  }

  return {
    url: payload.data.url,
    displayUrl: payload.data.display_url || payload.data.url,
    imageName:
      payload.data.image?.filename ||
      payload.data.title ||
      file.originalname ||
      'image',
  };
}
