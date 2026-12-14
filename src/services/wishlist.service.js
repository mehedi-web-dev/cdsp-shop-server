import Wishlist from '../models/wishlist.model.js';
import Product from '../models/product.model.js';
import { AppError } from '../utils/appError.js';
import { assertValidObjectId } from '../utils/slugify.js';

const PRODUCT_POPULATE_FIELDS = 'name slug price compareAtPrice images stock isActive category';

async function formatWishlist(wishlist) {
  if (!wishlist) {
    return {
      products: [],
      totalItems: 0,
    };
  }

  await wishlist.populate({
    path: 'products',
    select: PRODUCT_POPULATE_FIELDS,
    populate: { path: 'category', select: 'name slug' },
  });

  // Remove references to deleted products safely
  const validProducts = wishlist.products.filter((product) => product !== null);
  if (validProducts.length !== wishlist.products.length) {
    wishlist.products = validProducts.map((product) => product._id);
    await wishlist.save();
    await wishlist.populate({
      path: 'products',
      select: PRODUCT_POPULATE_FIELDS,
      populate: { path: 'category', select: 'name slug' },
    });
  }

  return {
    _id: wishlist._id,
    user: wishlist.user,
    products: wishlist.products,
    totalItems: wishlist.products.length,
    updatedAt: wishlist.updatedAt,
  };
}

export async function getWishlist(userId) {
  const wishlist = await Wishlist.findOne({ user: userId });
  return formatWishlist(wishlist);
}

export async function addToWishlist(userId, productId) {
  assertValidObjectId(productId, 'product');

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found', 404);
  }
  if (!product.isActive) {
    throw new AppError('Product is not available', 400);
  }

  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = new Wishlist({ user: userId, products: [] });
  }

  const alreadyExists = wishlist.products.some(
    (id) => id.toString() === productId
  );
  if (alreadyExists) {
    throw new AppError('Product is already in wishlist', 409);
  }

  wishlist.products.push(productId);
  await wishlist.save();
  return formatWishlist(wishlist);
}

export async function removeFromWishlist(userId, productId) {
  assertValidObjectId(productId, 'product');

  const wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    throw new AppError('Product not found in wishlist', 404);
  }

  const initialLength = wishlist.products.length;
  wishlist.products = wishlist.products.filter(
    (id) => id.toString() !== productId
  );

  if (wishlist.products.length === initialLength) {
    throw new AppError('Product not found in wishlist', 404);
  }

  await wishlist.save();
  return formatWishlist(wishlist);
}

export async function clearWishlist(userId) {
  const wishlist = await Wishlist.findOne({ user: userId });
  if (wishlist) {
    wishlist.products = [];
    await wishlist.save();
  }
  return formatWishlist(wishlist);
}
