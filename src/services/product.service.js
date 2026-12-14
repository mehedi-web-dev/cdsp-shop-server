import mongoose from 'mongoose';
import Category from '../models/category.model.js';
import Product from '../models/product.model.js';
import { AppError } from '../utils/appError.js';
import {
  assertValidObjectId,
  escapeRegex,
  generateSlug,
} from '../utils/slugify.js';
import { applyProductAttributeFilters } from '../utils/productFilter.js';

const SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
};

export async function listProducts(query) {
  const { category, minPrice, maxPrice, page, limit, sort } = query;

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError('minPrice cannot be greater than maxPrice', 400);
  }

  const filter = { isActive: true };
  applyProductAttributeFilters(filter, query);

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

  const sanitizedData = { ...data };
  if (data.relatedProducts !== undefined) {
    sanitizedData.relatedProducts = await validateRelatedProductIds(
      data.relatedProducts
    );
  }

  const product = await Product.create({
    ...sanitizedData,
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
  if (data.relatedProducts !== undefined) {
    updateData.relatedProducts = await validateRelatedProductIds(
      data.relatedProducts,
      id
    );
  }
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

async function validateRelatedProductIds(relatedProducts, currentProductId) {
  const uniqueIds = Array.from(new Set(relatedProducts.map(String)));
  if (uniqueIds.length === 0) {
    return [];
  }

  if (currentProductId && uniqueIds.includes(currentProductId.toString())) {
    throw new AppError(
      'Product cannot reference itself in relatedProducts',
      400
    );
  }

  const existingCount = await Product.countDocuments({
    _id: { $in: uniqueIds },
  });
  if (existingCount !== uniqueIds.length) {
    throw new AppError(
      'One or more related product IDs do not exist',
      400
    );
  }

  return uniqueIds;
}

function toPublicCategoryShape(productDoc) {
  const obj = productDoc.toJSON();
  if (obj.category && typeof obj.category === 'object') {
    obj.category = {
      _id: obj.category._id,
      name: obj.category.name,
      slug: obj.category.slug,
    };
  }
  return obj;
}

function scoreRelatedCandidate(target, candidate) {
  let score = 0;

  const targetCatId =
    target.category?._id?.toString() || target.category?.toString();
  const candCatId =
    candidate.category?._id?.toString() || candidate.category?.toString();

  if (targetCatId && candCatId && targetCatId === candCatId) {
    score += 40;
  }

  if (
    target.productType &&
    candidate.productType &&
    target.productType.toLowerCase() === candidate.productType.toLowerCase()
  ) {
    score += 30;
  }

  if (Array.isArray(target.tags) && Array.isArray(candidate.tags)) {
    const targetTags = new Set(target.tags.map((t) => t.toLowerCase()));
    let tagMatches = 0;
    for (const t of candidate.tags) {
      if (targetTags.has(t.toLowerCase())) {
        tagMatches += 1;
      }
    }
    score += Math.min(tagMatches * 15, 45);
  }

  if (
    target.brand &&
    candidate.brand &&
    target.brand.toLowerCase() === candidate.brand.toLowerCase()
  ) {
    score += 20;
  }

  if (typeof target.price === 'number' && target.price > 0) {
    const diffRatio = Math.abs(candidate.price - target.price) / target.price;
    if (diffRatio <= 0.15) {
      score += 25;
    } else if (diffRatio <= 0.3) {
      score += 15;
    }
  } else if (Math.abs(candidate.price - (target.price || 0)) <= 500) {
    score += 15;
  }

  if (score > 0 && candidate.stock > 0) {
    score += 5;
  }

  return score;
}

export async function getRelatedProducts(productId, limit = 8) {
  assertValidObjectId(productId, 'product');

  const target = await Product.findOne({
    _id: productId,
    isActive: true,
  }).populate('category', 'name slug isActive');

  if (!target) {
    throw new AppError('Product not found', 404);
  }

  const seenIds = new Set([target._id.toString()]);
  const results = [];

  // 1. Admin-selected manual recommendations (highest priority, preserving order)
  const manualIds = (target.relatedProducts || [])
    .map((id) => id.toString())
    .filter((id) => !seenIds.has(id));

  if (manualIds.length > 0) {
    const manualCandidates = await Product.find({
      _id: { $in: manualIds },
      isActive: true,
    }).populate('category', 'name slug isActive');

    const byId = new Map(
      manualCandidates
        .filter((c) => c.category && c.category.isActive !== false)
        .map((c) => [c._id.toString(), c])
    );

    for (const id of manualIds) {
      if (results.length >= limit) break;
      const doc = byId.get(id);
      if (doc && !seenIds.has(id)) {
        seenIds.add(id);
        results.push(toPublicCategoryShape(doc));
      }
    }
  }

  if (results.length >= limit) {
    return results;
  }

  // 2. Automatic rule-based signal matching
  const orClauses = [];
  const targetCatId = target.category?._id || target.category;
  if (targetCatId) {
    orClauses.push({ category: targetCatId });
  }
  if (target.productType) {
    orClauses.push({
      productType: new RegExp(`^${escapeRegex(target.productType)}$`, 'i'),
    });
  }
  if (Array.isArray(target.tags) && target.tags.length > 0) {
    orClauses.push({
      tags: {
        $in: target.tags.map((t) => new RegExp(`^${escapeRegex(t)}$`, 'i')),
      },
    });
  }
  if (target.brand) {
    orClauses.push({
      brand: new RegExp(`^${escapeRegex(target.brand)}$`, 'i'),
    });
  }
  if (typeof target.price === 'number') {
    const minSimilar =
      target.price > 0 ? Math.floor(target.price * 0.7) : 0;
    const maxSimilar =
      target.price > 0 ? Math.ceil(target.price * 1.3) : 500;
    orClauses.push({ price: { $gte: minSimilar, $lte: maxSimilar } });
  }

  if (orClauses.length === 0) {
    return results;
  }

  const autoCandidates = await Product.find({
    _id: { $nin: Array.from(seenIds) },
    isActive: true,
    $or: orClauses,
  })
    .populate('category', 'name slug isActive')
    .limit(100);

  const scored = autoCandidates
    .filter((c) => c.category && c.category.isActive !== false)
    .map((candidate) => ({
      candidate,
      score: scoreRelatedCandidate(target, candidate),
      priceDiff: Math.abs(candidate.price - target.price),
    }))
    .filter((entry) => entry.score > 0);

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.priceDiff !== b.priceDiff) return a.priceDiff - b.priceDiff;
    const aTime = new Date(a.candidate.createdAt || 0).getTime();
    const bTime = new Date(b.candidate.createdAt || 0).getTime();
    if (bTime !== aTime) return bTime - aTime;
    return a.candidate._id.toString().localeCompare(b.candidate._id.toString());
  });

  for (const { candidate } of scored) {
    if (results.length >= limit) break;
    const id = candidate._id.toString();
    if (!seenIds.has(id)) {
      seenIds.add(id);
      results.push(toPublicCategoryShape(candidate));
    }
  }

  return results;
}

export async function deleteProduct(id) {
  assertValidObjectId(id, 'product');

  const product = await Product.findByIdAndDelete(id);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  return product;
}
