import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const optionalBooleanString = z
  .enum(['true', 'false'])
  .transform((val) => val === 'true')
  .optional();

export const adminProductQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  productType: z.string().trim().optional(),
  tag: z.string().trim().optional(),
  size: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  gender: z.enum(['men', 'women', 'unisex', 'youth']).optional(),
  minPrice: z.coerce.number().min(0, 'minPrice cannot be negative').optional(),
  maxPrice: z.coerce.number().min(0, 'maxPrice cannot be negative').optional(),
  isActive: optionalBooleanString,
  isFeatured: optionalBooleanString,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort: z
    .enum([
      'newest',
      'oldest',
      'price_asc',
      'price_desc',
      'name_asc',
      'name_desc',
    ])
    .default('newest'),
});

export const adminCategoryQuerySchema = z.object({
  search: z.string().trim().optional(),
  isActive: optionalBooleanString,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z
    .enum(['name_asc', 'name_desc', 'newest', 'oldest'])
    .default('name_asc'),
});

export const adminCustomerQuerySchema = z.object({
  search: z.string().trim().optional(),
  isActive: optionalBooleanString,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort: z
    .enum(['newest', 'oldest', 'name_asc', 'name_desc'])
    .default('newest'),
});

export const productIdParamSchema = z.object({
  id: z
    .string({ error: 'Product ID is required' })
    .trim()
    .regex(objectIdRegex, 'Invalid product ID'),
});

export const customerIdParamSchema = z.object({
  id: z
    .string({ error: 'Customer ID is required' })
    .trim()
    .regex(objectIdRegex, 'Invalid customer ID'),
});

export const updateCustomerStatusSchema = z.object({
  isActive: z.boolean({ error: 'isActive must be a boolean' }),
});
