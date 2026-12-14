import {
  addToCartSchema,
  updateCartItemSchema,
} from '../validators/cart.validator.js';
import * as cartService from '../services/cart.service.js';

export async function getCart(req, res) {
  const cart = await cartService.getCart(req.user._id);

  res.status(200).json({
    success: true,
    data: { cart },
  });
}

export async function addToCart(req, res) {
  const payload = addToCartSchema.parse(req.body ?? {});
  const cart = await cartService.addToCart(req.user._id, payload);

  res.status(200).json({
    success: true,
    message: 'Product added to cart',
    data: { cart },
  });
}

export async function updateCartItem(req, res) {
  const payload = updateCartItemSchema.parse(req.body ?? {});
  const cart = await cartService.updateCartItemQuantity(
    req.user._id,
    req.params.productId,
    payload
  );

  res.status(200).json({
    success: true,
    message: 'Cart item updated',
    data: { cart },
  });
}

export async function removeCartItem(req, res) {
  const selectedSize =
    req.query?.selectedSize ?? req.body?.selectedSize ?? undefined;
  const selectedColor =
    req.query?.selectedColor ?? req.body?.selectedColor ?? undefined;

  const cart = await cartService.removeCartItem(
    req.user._id,
    req.params.productId,
    {
      ...(selectedSize !== undefined ? { selectedSize: String(selectedSize) } : {}),
      ...(selectedColor !== undefined ? { selectedColor: String(selectedColor) } : {}),
    }
  );

  res.status(200).json({
    success: true,
    message: 'Product removed from cart',
    data: { cart },
  });
}

export async function clearCart(req, res) {
  const cart = await cartService.clearCart(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Cart cleared',
    data: { cart },
  });
}
