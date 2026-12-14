import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Category from '../models/category.model.js';
import Product from '../models/product.model.js';
import { createProductSchema } from '../validators/product.validator.js';

function buildVariantProducts(sportsCategoryId) {
  return [
    {
      name: 'CDSP Pro Football Boots',
      slug: 'cdsp-pro-football-boots',
      description:
        'High-traction firm-ground football boots engineered with a lightweight synthetic upper and responsive soleplate for match performance.',
      shortDescription: 'Lightweight firm-ground football boots.',
      price: 3500,
      compareAtPrice: 4200,
      sku: 'CDSP-BOOT-001',
      stock: 10,
      images: [
        'https://images.unsplash.com/photo-1511886929837-354d827aae26?w=800',
      ],
      category: sportsCategoryId,
      brand: 'CDSP Pro',
      productType: 'Football Boots',
      tags: ['Football Boots'],
      sizes: ['39', '40', '41', '42', '43', '44', '45'],
      colors: [],
      gender: 'men',
      material: 'Synthetic Knit & TPU Soleplate',
      isFeatured: true,
      isActive: true,
    },
    {
      name: 'CDSP Performance Football Jersey',
      slug: 'cdsp-performance-football-jersey',
      description:
        'Breathable moisture-wicking match jersey crafted with micro-mesh ventilation panels for training and competitive play.',
      shortDescription: 'Breathable moisture-wicking football jersey.',
      price: 1250,
      compareAtPrice: 1500,
      sku: 'CDSP-JRS-001',
      stock: 10,
      images: [
        'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=800',
      ],
      category: sportsCategoryId,
      brand: 'CDSP Performance',
      productType: 'Football Jerseys',
      tags: ['Football Jerseys'],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Black', 'White', 'Red'],
      gender: 'unisex',
      material: '100% Recycled Polyester Mesh',
      isFeatured: true,
      isActive: true,
    },
  ];
}

async function seedSportsVariants() {
  const conn = await connectDB();
  if (!conn) {
    console.error('MONGODB_URI is required to seed sports variant products.');
    process.exit(1);
  }

  try {
    const sportsCategory = await Category.findOne({ slug: 'sports-fitness' });
    if (!sportsCategory) {
      console.error('Sports & Fitness category (slug: sports-fitness) not found.');
      process.exitCode = 1;
      return;
    }

    const products = buildVariantProducts(sportsCategory._id.toString());

    for (const productData of products) {
      const validated = createProductSchema.parse(productData);
      const existing = await Product.findOne({ slug: validated.slug });

      if (existing) {
        console.log(
          `EXISTS: ${existing.slug} (id: ${existing._id}, sizes: ${JSON.stringify(existing.sizes)}, colors: ${JSON.stringify(existing.colors)})`
        );
      } else {
        const created = await Product.create({
          ...validated,
          sku: validated.sku.toUpperCase(),
        });
        console.log(
          `CREATED: ${created.slug} (id: ${created._id}, sizes: ${JSON.stringify(created.sizes)}, colors: ${JSON.stringify(created.colors)})`
        );
      }
    }
  } finally {
    await mongoose.disconnect();
  }
}

seedSportsVariants().catch((error) => {
  console.error('Sports variant seed failed:', error.message);
  process.exit(1);
});
