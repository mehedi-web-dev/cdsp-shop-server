import Cart from '../models/cart.model.js';
import Product from '../models/product.model.js';
import { AppError } from '../utils/appError.js';
import { assertValidObjectId } from '../utils/slugify.js';

const PRODUCT_POPULATE_FIELDS =
  'name slug price compareAtPrice images stock isActive category sizes colors';

function validateAndNormalizeVariant(product, selectedSize = '', selectedColor = '') {
  const productSizes = Array.isArray(product.sizes) ? product.sizes : [];
  const productColors = Array.isArray(product.colors) ? product.colors : [];

  let normalizedSize = '';
  let normalizedColor = '';

  if (productSizes.length > 0) {
    if (!selectedSize) {
      throw new AppError('Please select a valid size for this product', 400);
    }
    const matchedSize = productSizes.find(
      (s) => s.toLowerCase() === selectedSize.toLowerCase()
    );
    if (!matchedSize) {
      throw new AppError(
        `Invalid size "${selectedSize}". Available sizes: ${productSizes.join(', ')}`,
        400
      );
    }
    normalizedSize = matchedSize;
  } else if (selectedSize) {
    throw new AppError('This product does not support size selection', 400);
  }

  if (productColors.length > 0) {
    if (!selectedColor) {
      throw new AppError('Please select a valid color for this product', 400);
    }
    const matchedColor = productColors.find(
      (c) => c.toLowerCase() === selectedColor.toLowerCase()
    );
    if (!matchedColor) {
      throw new AppError(
        `Invalid color "${selectedColor}". Available colors: ${productColors.join(', ')}`,
        400
      );
    }
    normalizedColor = matchedColor;
  } else if (selectedColor) {
    throw new AppError('This product does not support color selection', 400);
  }

  return { selectedSize: normalizedSize, selectedColor: normalizedColor };
}

function findCartItemIndex(cart, productId, selectedSize, selectedColor) {
  const hasVariantFilter =
    selectedSize !== undefined || selectedColor !== undefined;

  if (hasVariantFilter) {
    const targetSize = (selectedSize || '').toLowerCase();
    const targetColor = (selectedColor || '').toLowerCase();

    return cart.items.findIndex(
      (item) =>
        item.product.toString() === productId &&
        (item.selectedSize || '').toLowerCase() === targetSize &&
        (item.selectedColor || '').toLowerCase() === targetColor
    );
  }

  const matchingIndices = [];
  cart.items.forEach((item, idx) => {
    if (item.product.toString() === productId) {
      matchingIndices.push(idx);
    }
  });

  if (matchingIndices.length > 1) {
    throw new AppError(
      'Multiple variants of this product exist in your cart. Please specify selectedSize and selectedColor.',
      400
    );
  }

  return matchingIndices[0] ?? -1;
}

function getOtherVariantQuantity(cart, productId, excludeIndex = -1) {
  return cart.items.reduce((sum, item, idx) => {
    if (idx !== excludeIndex && item.product.toString() === productId) {
      return sum + item.quantity;
    }
    return sum;
  }, 0);
}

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
      selectedSize: item.selectedSize || '',
      selectedColor: item.selectedColor || '',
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
      selectedSize: item.selectedSize || '',
      selectedColor: item.selectedColor || '',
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

export async function addToCart(
  userId,
  { productId, quantity, selectedSize = '', selectedColor = '' }
) {
  assertValidObjectId(productId, 'product');

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found', 404);
  }
  if (!product.isActive) {
    throw new AppError('Product is not available', 400);
  }

  const normalizedVariant = validateAndNormalizeVariant(
    product,
    selectedSize,
    selectedColor
  );

  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  const existingIndex = findCartItemIndex(
    cart,
    productId,
    normalizedVariant.selectedSize,
    normalizedVariant.selectedColor
  );

  const nextQuantity =
    existingIndex > -1
      ? cart.items[existingIndex].quantity + quantity
      : quantity;

  const totalRequestedForProduct =
    getOtherVariantQuantity(cart, productId, existingIndex) + nextQuantity;

  if (totalRequestedForProduct > product.stock) {
    throw new AppError(
      `Insufficient stock. Available stock: ${product.stock}`,
      400
    );
  }

  if (existingIndex > -1) {
    cart.items[existingIndex].quantity = nextQuantity;
  } else {
    cart.items.push({
      product: productId,
      quantity: nextQuantity,
      selectedSize: normalizedVariant.selectedSize,
      selectedColor: normalizedVariant.selectedColor,
    });
  }

  await cart.save();
  return formatCart(cart);
}

export async function updateCartItemQuantity(
  userId,
  productId,
  { quantity, selectedSize, selectedColor }
) {
  assertValidObjectId(productId, 'product');

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new AppError('Product not found in cart', 404);
  }

  const existingIndex = findCartItemIndex(
    cart,
    productId,
    selectedSize,
    selectedColor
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

  const totalRequestedForProduct =
    getOtherVariantQuantity(cart, productId, existingIndex) + quantity;

  if (totalRequestedForProduct > product.stock) {
    throw new AppError(
      `Insufficient stock. Available stock: ${product.stock}`,
      400
    );
  }

  cart.items[existingIndex].quantity = quantity;
  await cart.save();
  return formatCart(cart);
}

export async function removeCartItem(
  userId,
  productId,
  { selectedSize, selectedColor } = {}
) {
  assertValidObjectId(productId, 'product');

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new AppError('Product not found in cart', 404);
  }

  const existingIndex = findCartItemIndex(
    cart,
    productId,
    selectedSize,
    selectedColor
  );
  if (existingIndex === -1) {
    throw new AppError('Product not found in cart', 404);
  }

  cart.items.splice(existingIndex, 1);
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
