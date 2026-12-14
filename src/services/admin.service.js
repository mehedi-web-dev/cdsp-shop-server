import mongoose from 'mongoose';
import Category from '../models/category.model.js';
import Product from '../models/product.model.js';
import User from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { escapeRegex } from '../utils/slugify.js';
import { applyProductAttributeFilters } from '../utils/productFilter.js';

const PRODUCT_SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
};

const CATEGORY_SORT_MAP = {
  name_asc: { name: 1 },
  name_desc: { name: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
};

const CUSTOMER_SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
};

const SAFE_CUSTOMER_FIELDS = 'name email phone role isActive createdAt updatedAt';

export async function listAdminProducts(query) {
  const {
    category,
    minPrice,
    maxPrice,
    isActive,
    isFeatured,
    page,
    limit,
    sort,
  } = query;

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError('minPrice cannot be greater than maxPrice', 400);
  }

  const filter = {};

  if (isActive !== undefined) {
    filter.isActive = isActive;
  }
  if (isFeatured !== undefined) {
    filter.isFeatured = isFeatured;
  }
  applyProductAttributeFilters(filter, query);

  if (category) {
    if (mongoose.isValidObjectId(category)) {
      filter.category = category;
    } else {
      const matchedCategory = await Category.findOne({
        slug: category.toLowerCase(),
      }).select('_id');

      if (!matchedCategory) {
        return {
          products: [],
          pagination: {
            total: 0,
            page,
            limit,
            totalPages: 0,
          },
        };
      }
      filter.category = matchedCategory._id;
    }
  }

  const skip = (page - 1) * limit;
  const sortOrder = PRODUCT_SORT_MAP[sort] || PRODUCT_SORT_MAP.newest;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug isActive')
      .sort(sortOrder)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getAdminProductById(productId) {
  const product = await Product.findById(productId)
    .populate('category', 'name slug isActive')
    .populate('relatedProducts', 'name slug sku price images isActive');

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  return product;
}

export async function listAdminCategories(query) {
  const { search, isActive, page, limit, sort } = query;

  const filter = {};
  if (isActive !== undefined) {
    filter.isActive = isActive;
  }
  if (search) {
    filter.name = { $regex: escapeRegex(search), $options: 'i' };
  }

  const skip = (page - 1) * limit;
  const sortOrder = CATEGORY_SORT_MAP[sort] || CATEGORY_SORT_MAP.name_asc;

  const [categories, total] = await Promise.all([
    Category.find(filter).sort(sortOrder).skip(skip).limit(limit),
    Category.countDocuments(filter),
  ]);

  return {
    categories,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function listCustomers(query) {
  const { search, isActive, page, limit, sort } = query;

  const filter = { role: 'customer' };
  if (isActive !== undefined) {
    filter.isActive = isActive;
  }
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const skip = (page - 1) * limit;
  const sortOrder = CUSTOMER_SORT_MAP[sort] || CUSTOMER_SORT_MAP.newest;

  const [customers, total] = await Promise.all([
    User.find(filter)
      .select(SAFE_CUSTOMER_FIELDS)
      .sort(sortOrder)
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    customers,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getCustomerById(customerId) {
  const customer = await User.findOne({
    _id: customerId,
    role: 'customer',
  }).select(SAFE_CUSTOMER_FIELDS);

  if (!customer) {
    throw new AppError('Customer not found', 404);
  }

  return customer;
}

export async function updateCustomerStatus(
  customerId,
  isActive,
  currentAdminId
) {
  if (customerId === currentAdminId.toString()) {
    throw new AppError('You cannot modify your own account status', 400);
  }

  const customer = await User.findOneAndUpdate(
    { _id: customerId, role: 'customer' },
    { $set: { isActive } },
    { returnDocument: 'after', runValidators: true }
  ).select(SAFE_CUSTOMER_FIELDS);

  if (!customer) {
    throw new AppError('Customer not found', 404);
  }

  return customer;
}
