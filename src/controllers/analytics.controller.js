import {
  lowStockQuerySchema,
  overviewQuerySchema,
  paginatedAnalyticsQuerySchema,
  salesQuerySchema,
} from '../validators/analytics.validator.js';
import * as analyticsService from '../services/analytics.service.js';

export async function getOverview(req, res) {
  const query = overviewQuerySchema.parse(req.query ?? {});
  const overview = await analyticsService.getAnalyticsOverview(query);

  res.status(200).json({
    success: true,
    data: { overview },
  });
}

export async function getSales(req, res) {
  const query = salesQuerySchema.parse(req.query ?? {});
  const sales = await analyticsService.getSalesAnalytics(query);

  res.status(200).json({
    success: true,
    data: sales,
  });
}

export async function getTopProducts(req, res) {
  const query = paginatedAnalyticsQuerySchema.parse(req.query ?? {});
  const result = await analyticsService.getTopProducts(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getTopCategories(req, res) {
  const query = paginatedAnalyticsQuerySchema.parse(req.query ?? {});
  const result = await analyticsService.getTopCategories(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getLowStock(req, res) {
  const query = lowStockQuerySchema.parse(req.query ?? {});
  const result = await analyticsService.getLowStockProducts(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}
