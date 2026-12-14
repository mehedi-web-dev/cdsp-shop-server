import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const addToCartSchema = z.object({
  productId: z
    .string({ error: 'Product ID is required' })
    .trim()
    .regex(objectIdRegex, 'Invalid product ID'),
  quantity: z
    .number({ error: 'Quantity must be a number' })
    .int('Quantity must be an integer')
    .min(1, 'Quantity must be at least 1')
    .default(1),
  selectedSize: z.string().trim().max(30).optional().default(''),
  selectedColor: z.string().trim().max(50).optional().default(''),
});

export const updateCartItemSchema = z.object({
  quantity: z
    .number({ error: 'Quantity must be a number' })
    .int('Quantity must be an integer')
    .min(1, 'Quantity must be at least 1'),
  selectedSize: z.string().trim().max(30).optional(),
  selectedColor: z.string().trim().max(50).optional(),
});
