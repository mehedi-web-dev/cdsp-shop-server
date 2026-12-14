import Category from '../models/category.model.js';
import Product from '../models/product.model.js';
import { AppError } from '../utils/appError.js';
import { assertValidObjectId, generateSlug } from '../utils/slugify.js';

export async function listCategories() {
  return Category.find({ isActive: true }).sort({ name: 1 });
}

export async function getCategoryBySlug(slug) {
  const category = await Category.findOne({
    slug: String(slug).toLowerCase(),
    isActive: true,
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  return category;
}

export async function createCategory(data) {
  const slug = generateSlug(data.slug || data.name);
  if (!slug) {
    throw new AppError('Invalid category slug', 400);
  }

  return Category.create({
    ...data,
    slug,
  });
}

export async function updateCategory(id, data) {
  assertValidObjectId(id, 'category');

  const updateData = { ...data };
  if (data.slug !== undefined) {
    const slug = generateSlug(data.slug);
    if (!slug) {
      throw new AppError('Invalid category slug', 400);
    }
    updateData.slug = slug;
  }

  const category = await Category.findByIdAndUpdate(id, updateData, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  return category;
}

export async function deleteCategory(id) {
  assertValidObjectId(id, 'category');

  const category = await Category.findById(id);
  if (!category) {
    throw new AppError('Category not found', 404);
  }

  const hasProducts = await Product.exists({ category: id });
  if (hasProducts) {
    throw new AppError(
      'Cannot delete category that contains products. Reassign or delete its products first.',
      409
    );
  }

  await category.deleteOne();
  return category;
}
