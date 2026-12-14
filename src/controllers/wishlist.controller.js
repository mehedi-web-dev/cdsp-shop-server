import * as wishlistService from '../services/wishlist.service.js';

export async function getWishlist(req, res) {
  const wishlist = await wishlistService.getWishlist(req.user._id);

  res.status(200).json({
    success: true,
    data: { wishlist },
  });
}

export async function addToWishlist(req, res) {
  const wishlist = await wishlistService.addToWishlist(
    req.user._id,
    req.params.productId
  );

  res.status(200).json({
    success: true,
    message: 'Product added to wishlist',
    data: { wishlist },
  });
}

export async function removeFromWishlist(req, res) {
  const wishlist = await wishlistService.removeFromWishlist(
    req.user._id,
    req.params.productId
  );

  res.status(200).json({
    success: true,
    message: 'Product removed from wishlist',
    data: { wishlist },
  });
}

export async function clearWishlist(req, res) {
  const wishlist = await wishlistService.clearWishlist(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Wishlist cleared',
    data: { wishlist },
  });
}
