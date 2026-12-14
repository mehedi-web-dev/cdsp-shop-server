import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const productBaseSchema = z.object({
  name: z
    .string({ error: 'Product name is required' })
    .trim()
    .min(2, 'Product name must be at least 2 characters')
    .max(200, 'Product name must be at most 200 characters'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug must be at least 2 characters')
    .max(220, 'Slug must be at most 220 characters')
    .optional(),
  description: z
    .string({ error: 'Product description is required' })
    .trim()
    .min(1, 'Product description is required'),
  shortDescription: z.string().trim().max(500).optional(),
  price: z
    .number({ error: 'Price must be a number' })
    .finite('Price must be a finite number')
    .min(0, 'Price cannot be negative'),
  compareAtPrice: z
    .number({ error: 'Compare-at price must be a number' })
    .finite('Compare-at price must be a finite number')
    .min(0, 'Compare-at price cannot be negative')
    .nullable()
    .optional(),
  sku: z
    .string({ error: 'SKU is required' })
    .trim()
    .min(2, 'SKU must be at least 2 characters')
    .max(64, 'SKU must be at most 64 characters'),
  stock: z
    .number({ error: 'Stock must be a number' })
    .int('Stock must be an integer')
    .min(0, 'Stock cannot be negative'),
  images: z
    .array(z.string().trim().url('Each image must be a valid URL'))
    .optional(),
  category: z
    .string({ error: 'Category is required' })
    .trim()
    .regex(objectIdRegex, 'Invalid category ID'),
  brand: z.string().trim().max(100).optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
  sizes: z.array(z.string().trim().min(1).max(30)).optional(),
  colors: z.array(z.string().trim().min(1).max(50)).optional(),
  gender: z.enum(['', 'men', 'women', 'unisex', 'youth']).optional(),
  productType: z.string().trim().max(100).optional(),
  material: z.string().trim().max(100).optional(),
  relatedProducts: z
    .array(
      z
        .string()
        .trim()
        .regex(objectIdRegex, 'Invalid related product ID')
    )
    .max(20, 'At most 20 related products can be selected')
    .optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const createProductSchema = productBaseSchema.refine(
  (data) =>
    data.compareAtPrice == null || data.compareAtPrice >= data.price,
  {
    message: 'Compare-at price must be greater than or equal to price',
    path: ['compareAtPrice'],
  }
);

export const updateProductSchema = productBaseSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  })
  .refine(
    (data) =>
      data.price == null ||
      data.compareAtPrice == null ||
      data.compareAtPrice >= data.price,
    {
      message: 'Compare-at price must be greater than or equal to price',
      path: ['compareAtPrice'],
    }
  );

export const productQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  productType: z.string().trim().optional(),
  tag: z.string().trim().optional(),
  size: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  gender: z.enum(['men', 'women', 'unisex', 'youth']).optional(),
  minPrice: z.coerce.number().min(0, 'minPrice cannot be negative').optional(),
  maxPrice: z.coerce.number().min(0, 'maxPrice cannot be negative').optional(),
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

export const relatedProductsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(8),
});
