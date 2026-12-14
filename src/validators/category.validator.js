import { z } from 'zod';

const optionalImageUrl = z
  .string()
  .trim()
  .url('Image must be a valid URL')
  .optional()
  .or(z.literal(''));

export const createCategorySchema = z.object({
  name: z
    .string({ error: 'Category name is required' })
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(100, 'Category name must be at most 100 characters'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug must be at least 2 characters')
    .max(120, 'Slug must be at most 120 characters')
    .optional(),
  description: z.string().trim().max(1000).optional(),
  image: optionalImageUrl,
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });
