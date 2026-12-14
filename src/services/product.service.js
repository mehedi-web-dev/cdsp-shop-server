import mongoose from 'mongoose';
import Category from '../models/category.model.js';
import Product from '../models/product.model.js';
import { AppError } from '../utils/appError.js';
import {
  assertValidObjectId,
  escapeRegex,
  generateSlug,
} from '../utils/slugify.js';

const SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
};

export async function listProducts(query) {
  const { search, category, minPrice, maxPrice, page, limit, sort } = query;

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError('minPrice cannot be greater than maxPrice', 400);
  }

  const filter = { isActive: true };

  if (search) {
    filter.name = { $regex: escapeRegex(search), $options: 'i' };
  }

  if (category) {
    if (mongoose.isValidObjectId(category)) {
      filter.category = category;
    } else {
      const matchedCategory = await Category.findOne({
        slug: category.toLowerCase(),
        isActive: true,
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

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const skip = (page - 1) * limit;
  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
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

export async function getFeaturedProducts(limit = 10) {
  return Product.find({ isActive: true, isFeatured: true })
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .limit(limit);
}

export async function getProductBySlug(slug) {
  const product = await Product.findOne({
    slug: String(slug).toLowerCase(),
    isActive: true,
  }).populate('category', 'name slug');

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  return product;
}

export async function createProduct(data) {
  assertValidObjectId(data.category, 'category');

  const categoryExists = await Category.exists({ _id: data.category });
  if (!categoryExists) {
    throw new AppError('Category not found', 404);
  }

  const slug = generateSlug(data.slug || data.name);
  if (!slug) {
    throw new AppError('Invalid product slug', 400);
  }

  const product = await Product.create({
    ...data,
    slug,
    sku: data.sku.toUpperCase(),
  });

  return product.populate('category', 'name slug');
}

export async function updateProduct(id, data) {
  assertValidObjectId(id, 'product');

  const existing = await Product.findById(id);
  if (!existing) {
    throw new AppError('Product not found', 404);
  }

  if (data.category !== undefined) {
    assertValidObjectId(data.category, 'category');
    const categoryExists = await Category.exists({ _id: data.category });
    if (!categoryExists) {
      throw new AppError('Category not found', 404);
    }
  }

  const nextPrice = data.price ?? existing.price;
  const nextCompareAt =
    data.compareAtPrice !== undefined
      ? data.compareAtPrice
      : existing.compareAtPrice;

  if (nextCompareAt != null && nextCompareAt < nextPrice) {
    throw new AppError(
      'Compare-at price must be greater than or equal to price',
      400
    );
  }

  const updateData = { ...data };
  if (data.slug !== undefined) {
    const slug = generateSlug(data.slug);
    if (!slug) {
      throw new AppError('Invalid product slug', 400);
    }
    updateData.slug = slug;
  }
  if (data.sku !== undefined) {
    updateData.sku = data.sku.toUpperCase();
  }

  const updated = await Product.findByIdAndUpdate(id, updateData, {
    returnDocument: 'after',
    runValidators: true,
  }).populate('category', 'name slug');

  return updated;
}

export async function deleteProduct(id) {
  assertValidObjectId(id, 'product');

  const product = await Product.findByIdAndDelete(id);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  return product;
}
