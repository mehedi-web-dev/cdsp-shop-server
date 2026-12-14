import {
  createProductSchema,
  productQuerySchema,
  relatedProductsQuerySchema,
  updateProductSchema,
} from '../validators/product.validator.js';
import * as productService from '../services/product.service.js';

export async function getProducts(req, res) {
  const query = productQuerySchema.parse(req.query ?? {});
  const result = await productService.listProducts(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getFeaturedProducts(req, res) {
  const products = await productService.getFeaturedProducts();

  res.status(200).json({
    success: true,
    data: { products },
  });
}

export async function getProductBySlug(req, res) {
  const product = await productService.getProductBySlug(req.params.slug);

  res.status(200).json({
    success: true,
    data: { product },
  });
}

export async function getRelatedProducts(req, res) {
  const { limit } = relatedProductsQuerySchema.parse(req.query ?? {});
  const products = await productService.getRelatedProducts(
    req.params.id,
    limit
  );

  res.status(200).json({
    success: true,
    data: { products },
  });
}

export async function createProduct(req, res) {
  const payload = createProductSchema.parse(req.body ?? {});
  const product = await productService.createProduct(payload);

  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: { product },
  });
}

export async function updateProduct(req, res) {
  const payload = updateProductSchema.parse(req.body ?? {});
  const product = await productService.updateProduct(req.params.id, payload);

  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: { product },
  });
}

export async function deleteProduct(req, res) {
  await productService.deleteProduct(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Product deleted successfully',
  });
}
