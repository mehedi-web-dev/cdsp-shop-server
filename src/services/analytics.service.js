import Order from '../models/order.model.js';
import Product from '../models/product.model.js';
import User from '../models/user.model.js';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function buildCreatedAtFilter(startDate, endDate) {
  if (!startDate && !endDate) {
    return null;
  }

  const range = {};
  if (startDate) {
    range.$gte = DATE_ONLY_REGEX.test(startDate)
      ? new Date(`${startDate}T00:00:00.000Z`)
      : new Date(startDate);
  }
  if (endDate) {
    range.$lte = DATE_ONLY_REGEX.test(endDate)
      ? new Date(`${endDate}T23:59:59.999Z`)
      : new Date(endDate);
  }
  return range;
}

function roundCurrency(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export async function getAnalyticsOverview({
  startDate,
  endDate,
  lowStockThreshold = 5,
}) {
  const createdAtFilter = buildCreatedAtFilter(startDate, endDate);
  const orderMatch = createdAtFilter ? { createdAt: createdAtFilter } : {};
  const customerFilter = {
    role: 'customer',
    ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
  };

  const [orderSummary, newCustomers, lowStockProducts] = await Promise.all([
    Order.aggregate([
      { $match: orderMatch },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          pendingOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'pending'] }, 1, 0] },
          },
          confirmedOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'confirmed'] }, 1, 0] },
          },
          processingOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'processing'] }, 1, 0] },
          },
          shippedOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'shipped'] }, 1, 0] },
          },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'delivered'] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'cancelled'] }, 1, 0] },
          },
          collectedRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$orderStatus', 'delivered'] },
                    { $eq: ['$paymentStatus', 'paid'] },
                  ],
                },
                '$totalAmount',
                0,
              ],
            },
          },
          paidDeliveredOrders: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$orderStatus', 'delivered'] },
                    { $eq: ['$paymentStatus', 'paid'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    User.countDocuments(customerFilter),
    Product.countDocuments({
      isActive: true,
      stock: { $lte: lowStockThreshold },
    }),
  ]);

  const stats = orderSummary[0] || {
    totalOrders: 0,
    pendingOrders: 0,
    confirmedOrders: 0,
    processingOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    collectedRevenue: 0,
    paidDeliveredOrders: 0,
  };

  return {
    totalOrders: stats.totalOrders,
    pendingOrders: stats.pendingOrders,
    confirmedOrders: stats.confirmedOrders,
    processingOrders: stats.processingOrders,
    shippedOrders: stats.shippedOrders,
    deliveredOrders: stats.deliveredOrders,
    cancelledOrders: stats.cancelledOrders,
    collectedRevenue: roundCurrency(stats.collectedRevenue),
    paidDeliveredOrders: stats.paidDeliveredOrders,
    newCustomers,
    lowStockProducts,
    lowStockThreshold,
  };
}

const PERIOD_FORMAT_MAP = {
  daily: '%Y-%m-%d',
  weekly: '%G-W%V',
  monthly: '%Y-%m',
};

export async function getSalesAnalytics({ startDate, endDate, period }) {
  const createdAtFilter = buildCreatedAtFilter(startDate, endDate);
  const match = {
    orderStatus: 'delivered',
    paymentStatus: 'paid',
    ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
  };

  const format = PERIOD_FORMAT_MAP[period] || PERIOD_FORMAT_MAP.daily;

  const series = await Order.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          $dateToString: {
            format,
            date: '$createdAt',
            timezone: 'UTC',
          },
        },
        revenue: { $sum: '$totalAmount' },
        ordersCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        period: '$_id',
        revenue: { $round: ['$revenue', 2] },
        ordersCount: 1,
      },
    },
  ]);

  const totalRevenue = roundCurrency(
    series.reduce((sum, entry) => sum + entry.revenue, 0)
  );
  const totalOrders = series.reduce((sum, entry) => sum + entry.ordersCount, 0);

  return {
    period,
    series,
    summary: {
      totalRevenue,
      totalOrders,
    },
  };
}

export async function getTopProducts({ startDate, endDate, page, limit }) {
  const createdAtFilter = buildCreatedAtFilter(startDate, endDate);
  const match = {
    orderStatus: 'delivered',
    paymentStatus: 'paid',
    ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
  };

  const skip = (page - 1) * limit;

  const [result] = await Order.aggregate([
    { $match: match },
    { $unwind: '$orderItems' },
    {
      $group: {
        _id: '$orderItems.product',
        name: { $last: '$orderItems.name' },
        image: { $last: '$orderItems.image' },
        unitsSold: { $sum: '$orderItems.quantity' },
        revenue: {
          $sum: { $multiply: ['$orderItems.price', '$orderItems.quantity'] },
        },
        ordersCount: { $sum: 1 },
        orderIds: { $addToSet: '$_id' },
      },
    },
    { $sort: { unitsSold: -1, revenue: -1, _id: 1 } },
    {
      $facet: {
        items: [
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: 'products',
              localField: '_id',
              foreignField: '_id',
              as: 'productDoc',
            },
          },
          {
            $unwind: {
              path: '$productDoc',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 0,
              productId: '$_id',
              name: { $ifNull: ['$productDoc.name', '$name'] },
              slug: '$productDoc.slug',
              sku: '$productDoc.sku',
              image: {
                $ifNull: [
                  { $arrayElemAt: ['$productDoc.images', 0] },
                  '$image',
                ],
              },
              currentStock: '$productDoc.stock',
              unitsSold: 1,
              revenue: { $round: ['$revenue', 2] },
              ordersCount: { $size: '$orderIds' },
            },
          },
        ],
        totalCount: [{ $count: 'count' }],
      },
    },
  ]);

  const total = result?.totalCount?.[0]?.count || 0;

  return {
    products: result?.items || [],
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getTopCategories({ startDate, endDate, page, limit }) {
  const createdAtFilter = buildCreatedAtFilter(startDate, endDate);
  const match = {
    orderStatus: 'delivered',
    paymentStatus: 'paid',
    ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
  };

  const skip = (page - 1) * limit;

  const [result] = await Order.aggregate([
    { $match: match },
    { $unwind: '$orderItems' },
    {
      $lookup: {
        from: 'products',
        localField: 'orderItems.product',
        foreignField: '_id',
        as: 'productDoc',
      },
    },
    { $unwind: '$productDoc' },
    {
      $lookup: {
        from: 'categories',
        localField: 'productDoc.category',
        foreignField: '_id',
        as: 'categoryDoc',
      },
    },
    { $unwind: '$categoryDoc' },
    {
      $group: {
        _id: '$categoryDoc._id',
        name: { $first: '$categoryDoc.name' },
        slug: { $first: '$categoryDoc.slug' },
        unitsSold: { $sum: '$orderItems.quantity' },
        revenue: {
          $sum: { $multiply: ['$orderItems.price', '$orderItems.quantity'] },
        },
      },
    },
    { $sort: { revenue: -1, unitsSold: -1, _id: 1 } },
    {
      $facet: {
        items: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              _id: 0,
              categoryId: '$_id',
              name: 1,
              slug: 1,
              unitsSold: 1,
              revenue: { $round: ['$revenue', 2] },
            },
          },
        ],
        totalCount: [{ $count: 'count' }],
      },
    },
  ]);

  const total = result?.totalCount?.[0]?.count || 0;

  return {
    categories: result?.items || [],
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getLowStockProducts({
  threshold,
  includeInactive,
  page,
  limit,
}) {
  const filter = {
    stock: { $lte: threshold },
    ...(includeInactive ? {} : { isActive: true }),
  };

  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .select('name slug sku stock price isActive category images')
      .populate('category', 'name slug')
      .sort({ stock: 1, name: 1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    threshold,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}
