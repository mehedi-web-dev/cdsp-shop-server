import Cart from '../models/cart.model.js';
import Product from '../models/product.model.js';
import { AppError } from '../utils/appError.js';
import { assertValidObjectId } from '../utils/slugify.js';

const PRODUCT_POPULATE_FIELDS = 'name slug price compareAtPrice images stock isActive category';

async function formatCart(cart) {
  if (!cart) {
    return {
      items: [],
      totalItems: 0,
      subtotal: 0,
    };
  }

  await cart.populate({
    path: 'items.product',
    select: PRODUCT_POPULATE_FIELDS,
    populate: { path: 'category', select: 'name slug' },
  });

  // Remove references to deleted products safely
  const validItems = cart.items.filter((item) => item.product !== null);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((item) => ({
      product: item.product._id,
      quantity: item.quantity,
    }));
    await cart.save();
    await cart.populate({
      path: 'items.product',
      select: PRODUCT_POPULATE_FIELDS,
      populate: { path: 'category', select: 'name slug' },
    });
  }

  let totalItems = 0;
  let subtotal = 0;

  const formattedItems = cart.items.map((item) => {
    const lineTotal = item.product.isActive
      ? item.product.price * item.quantity
      : 0;
    if (item.product.isActive) {
      totalItems += item.quantity;
      subtotal += lineTotal;
    }

    return {
      product: item.product,
      quantity: item.quantity,
      lineTotal: Math.round(lineTotal * 100) / 100,
    };
  });

  return {
    _id: cart._id,
    user: cart.user,
    items: formattedItems,
    totalItems,
    subtotal: Math.round(subtotal * 100) / 100,
    updatedAt: cart.updatedAt,
  };
}

export async function getCart(userId) {
  const cart = await Cart.findOne({ user: userId });
  return formatCart(cart);
}

export async function addToCart(userId, { productId, quantity }) {
  assertValidObjectId(productId, 'product');

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found', 404);
  }
  if (!product.isActive) {
    throw new AppError('Product is not available', 400);
  }

  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  const existingIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  const nextQuantity =
    existingIndex > -1
      ? cart.items[existingIndex].quantity + quantity
      : quantity;

  if (nextQuantity > product.stock) {
    throw new AppError(
      `Insufficient stock. Available stock: ${product.stock}`,
      400
    );
  }

  if (existingIndex > -1) {
    cart.items[existingIndex].quantity = nextQuantity;
  } else {
    cart.items.push({ product: productId, quantity: nextQuantity });
  }

  await cart.save();
  return formatCart(cart);
}

export async function updateCartItemQuantity(userId, productId, quantity) {
  assertValidObjectId(productId, 'product');

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new AppError('Product not found in cart', 404);
  }

  const existingIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );
  if (existingIndex === -1) {
    throw new AppError('Product not found in cart', 404);
  }

  const product = await Product.findById(productId);
  if (!product) {
    cart.items.splice(existingIndex, 1);
    await cart.save();
    throw new AppError('Product no longer exists', 404);
  }
  if (!product.isActive) {
    throw new AppError('Product is not available', 400);
  }
  if (quantity > product.stock) {
    throw new AppError(
      `Insufficient stock. Available stock: ${product.stock}`,
      400
    );
  }

  cart.items[existingIndex].quantity = quantity;
  await cart.save();
  return formatCart(cart);
}

export async function removeCartItem(userId, productId) {
  assertValidObjectId(productId, 'product');

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new AppError('Product not found in cart', 404);
  }

  const initialLength = cart.items.length;
  cart.items = cart.items.filter(
    (item) => item.product.toString() !== productId
  );

  if (cart.items.length === initialLength) {
    throw new AppError('Product not found in cart', 404);
  }

  await cart.save();
  return formatCart(cart);
}

export async function clearCart(userId) {
  const cart = await Cart.findOne({ user: userId });
  if (cart) {
    cart.items = [];
    await cart.save();
  }
  return formatCart(cart);
}
