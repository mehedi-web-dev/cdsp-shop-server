import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const shippingAddressSchema = z.object({
  fullName: z
    .string({ error: 'Full name is required' })
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name must be at most 120 characters'),
  phone: z
    .string({ error: 'Phone number is required' })
    .trim()
    .min(5, 'Phone number must be at least 5 characters')
    .max(25, 'Phone number must be at most 25 characters'),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  address: z
    .string({ error: 'Street address is required' })
    .trim()
    .min(5, 'Address must be at least 5 characters')
    .max(300, 'Address must be at most 300 characters'),
  city: z
    .string({ error: 'City is required' })
    .trim()
    .min(2, 'City must be at least 2 characters')
    .max(100, 'City must be at most 100 characters'),
  postalCode: z
    .string({ error: 'Postal code is required' })
    .trim()
    .min(2, 'Postal code must be at least 2 characters')
    .max(20, 'Postal code must be at most 20 characters'),
  country: z
    .string()
    .trim()
    .min(2, 'Country must be at least 2 characters')
    .max(100, 'Country must be at most 100 characters')
    .default('Bangladesh'),
});

export const checkoutSchema = z.object({
  shippingAddress: shippingAddressSchema,
  paymentMethod: z.enum(['COD', 'SSLCommerz'], {
    error: 'Payment method must be COD or SSLCommerz',
  }),
});

export const orderIdParamSchema = z.object({
  id: z
    .string({ error: 'Order ID is required' })
    .trim()
    .regex(objectIdRegex, 'Invalid order ID'),
});

export const updateOrderStatusSchema = z.object({
  orderStatus: z.enum(
    ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
    { error: 'Invalid order status' }
  ),
});

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'refunded'], {
    error: 'Invalid payment status',
  }),
  transactionId: z.string().trim().max(120).optional(),
});

export const orderQuerySchema = z.object({
  orderStatus: z
    .enum([
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
    ])
    .optional(),
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'refunded']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
