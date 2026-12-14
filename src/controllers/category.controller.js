import {
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validator.js';
import * as categoryService from '../services/category.service.js';

export async function getCategories(req, res) {
  const categories = await categoryService.listCategories();

  res.status(200).json({
    success: true,
    data: { categories },
  });
}

export async function getCategoryBySlug(req, res) {
  const category = await categoryService.getCategoryBySlug(req.params.slug);

  res.status(200).json({
    success: true,
    data: { category },
  });
}

export async function createCategory(req, res) {
  const payload = createCategorySchema.parse(req.body ?? {});
  const category = await categoryService.createCategory(payload);

  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    data: { category },
  });
}

export async function updateCategory(req, res) {
  const payload = updateCategorySchema.parse(req.body ?? {});
  const category = await categoryService.updateCategory(req.params.id, payload);

  res.status(200).json({
    success: true,
    message: 'Category updated successfully',
    data: { category },
  });
}

export async function deleteCategory(req, res) {
  await categoryService.deleteCategory(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Category deleted successfully',
  });
}
