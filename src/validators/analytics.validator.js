import { z } from 'zod';

const dateStringSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid date format. Use ISO date or YYYY-MM-DD.',
  });

const dateRangeBaseSchema = z.object({
  startDate: dateStringSchema.optional(),
  endDate: dateStringSchema.optional(),
});

function validateDateRange(data, ctx) {
  if (data.startDate && data.endDate) {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    if (start > end) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'startDate cannot be after endDate',
        path: ['startDate'],
      });
    }
  }
}

export const overviewQuerySchema = dateRangeBaseSchema
  .extend({
    lowStockThreshold: z.coerce.number().int().min(0).max(1000).default(5),
  })
  .superRefine(validateDateRange);

export const salesQuerySchema = dateRangeBaseSchema
  .extend({
    period: z.enum(['daily', 'weekly', 'monthly']).default('daily'),
  })
  .superRefine(validateDateRange);

export const paginatedAnalyticsQuerySchema = dateRangeBaseSchema
  .extend({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .superRefine(validateDateRange);

export const lowStockQuerySchema = z.object({
  threshold: z.coerce.number().int().min(0).max(1000).default(5),
  includeInactive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .default('false'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
