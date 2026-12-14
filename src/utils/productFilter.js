import { escapeRegex } from './slugify.js';

/**
 * Applies optional product attribute filters (search, productType, tag, size, brand, gender, price)
 * onto a Mongoose filter object.
 */
export function applyProductAttributeFilters(filter, query) {
  const { search, productType, tag, size, brand, gender, minPrice, maxPrice } =
    query;

  if (search) {
    filter.name = { $regex: escapeRegex(search), $options: 'i' };
  }

  if (tag) {
    filter.tags = { $regex: `^${escapeRegex(tag)}$`, $options: 'i' };
  }

  if (productType) {
    const exactRegex = {
      $regex: `^${escapeRegex(productType)}$`,
      $options: 'i',
    };
    filter.$or = [{ productType: exactRegex }, { tags: exactRegex }];
  }

  if (size) {
    filter.sizes = { $regex: `^${escapeRegex(size)}$`, $options: 'i' };
  }

  if (brand) {
    filter.brand = { $regex: `^${escapeRegex(brand)}$`, $options: 'i' };
  }

  if (gender) {
    filter.gender = gender.toLowerCase();
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }
}
