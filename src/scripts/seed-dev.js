import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Category from '../models/category.model.js';
import Product from '../models/product.model.js';

const SAMPLE_CATEGORIES = [
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'Audio gear, smartwatches, and everyday tech accessories.',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
    isActive: true,
  },
  {
    name: 'Fashion & Apparel',
    slug: 'fashion-apparel',
    description: 'Everyday essentials, outerwear, and footwear.',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=800',
    isActive: true,
  },
  {
    name: 'Home & Living',
    slug: 'home-living',
    description: 'Minimalist decor, lighting, and workspace organization.',
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800',
    isActive: true,
  },
  {
    name: 'Sports & Fitness',
    slug: 'sports-fitness',
    description: 'Football gear, sportswear, training equipment, and accessories.',
    image: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800',
    isActive: true,
  },
  {
    name: 'Seasonal Clearance',
    slug: 'seasonal-clearance',
    description: 'Archived seasonal catalog (inactive for public storefront).',
    image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800',
    isActive: false,
  },
];

function buildSampleProducts(categoryBySlug) {
  return [
    {
      name: 'CDSP Studio Wireless Headphones',
      slug: 'cdsp-studio-wireless-headphones',
      description:
        'Over-ear active noise cancelling wireless headphones with 40-hour battery life and USB-C fast charging.',
      shortDescription: 'ANC wireless headphones with 40h battery.',
      price: 4500,
      compareAtPrice: 5200,
      sku: 'CDSP-ELEC-001',
      stock: 25,
      images: [
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
      ],
      category: categoryBySlug.get('electronics'),
      brand: 'CDSP Audio',
      tags: ['headphones', 'wireless', 'audio'],
      isFeatured: true,
      isActive: true,
    },
    {
      name: 'ProFit AMOLED Smartwatch',
      slug: 'profit-amoled-smartwatch',
      description:
        'Water-resistant fitness smartwatch featuring heart-rate monitoring, sleep tracking, and 10-day battery.',
      shortDescription: 'AMOLED fitness smartwatch.',
      price: 3800,
      compareAtPrice: 4200,
      sku: 'CDSP-ELEC-002',
      stock: 18,
      images: [
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',
      ],
      category: categoryBySlug.get('electronics'),
      brand: 'CDSP Tech',
      tags: ['smartwatch', 'fitness', 'wearable'],
      isFeatured: true,
      isActive: true,
    },
    {
      name: 'Classic Cotton Crewneck Tee',
      slug: 'classic-cotton-crewneck-tee',
      description:
        'Breathable 100% combed cotton crewneck t-shirt tailored for everyday comfort.',
      shortDescription: '100% combed cotton t-shirt.',
      price: 750,
      compareAtPrice: 900,
      sku: 'CDSP-FASH-001',
      stock: 60,
      images: [
        'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800',
      ],
      category: categoryBySlug.get('fashion-apparel'),
      brand: 'CDSP Wear',
      tags: ['tshirt', 'cotton', 'apparel'],
      isFeatured: false,
      isActive: true,
    },
    {
      name: 'Minimalist Canvas Backpack',
      slug: 'minimalist-canvas-backpack',
      description:
        'Durable water-repellent canvas backpack with a padded 15-inch laptop sleeve.',
      shortDescription: 'Water-repellent 15-inch laptop backpack.',
      price: 2200,
      compareAtPrice: null,
      sku: 'CDSP-FASH-002',
      stock: 30,
      images: [
        'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800',
      ],
      category: categoryBySlug.get('fashion-apparel'),
      brand: 'CDSP Carry',
      tags: ['backpack', 'travel', 'laptop'],
      isFeatured: true,
      isActive: true,
    },
    {
      name: 'Nordic LED Desk Lamp',
      slug: 'nordic-led-desk-lamp',
      description:
        'Adjustable warm-to-cool LED desk lamp with touch dimmer and aluminum arm.',
      shortDescription: 'Dimmable aluminum LED desk lamp.',
      price: 1650,
      compareAtPrice: 1950,
      sku: 'CDSP-HOME-001',
      stock: 22,
      images: [
        'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800',
      ],
      category: categoryBySlug.get('home-living'),
      brand: 'CDSP Living',
      tags: ['lamp', 'desk', 'lighting'],
      isFeatured: false,
      isActive: true,
    },
    {
      name: 'Ceramic Pour-Over Coffee Set',
      slug: 'ceramic-pour-over-coffee-set',
      description:
        'Hand-glazed ceramic dripper and carafe crafted for clean morning brews.',
      shortDescription: 'Ceramic pour-over dripper and carafe.',
      price: 1400,
      compareAtPrice: null,
      sku: 'CDSP-HOME-002',
      stock: 15,
      images: [
        'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800',
      ],
      category: categoryBySlug.get('home-living'),
      brand: 'CDSP Living',
      tags: ['coffee', 'ceramic', 'kitchen'],
      isFeatured: false,
      isActive: true,
    },
    {
      name: 'Legacy Bluetooth Speaker (Discontinued)',
      slug: 'legacy-bluetooth-speaker-discontinued',
      description: 'Previous-generation portable speaker kept inactive for admin catalog testing.',
      shortDescription: 'Inactive sample electronics product.',
      price: 1800,
      compareAtPrice: 2400,
      sku: 'CDSP-INACT-001',
      stock: 0,
      images: [
        'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800',
      ],
      category: categoryBySlug.get('electronics'),
      brand: 'CDSP Audio',
      tags: ['speaker', 'inactive'],
      isFeatured: false,
      isActive: false,
    },
    {
      name: 'Winter Wool Scarf (Off-Season)',
      slug: 'winter-wool-scarf-off-season',
      description: 'Off-season winter scarf hidden from public storefront.',
      shortDescription: 'Inactive sample seasonal product.',
      price: 950,
      compareAtPrice: 1200,
      sku: 'CDSP-INACT-002',
      stock: 12,
      images: [
        'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?w=800',
      ],
      category: categoryBySlug.get('seasonal-clearance'),
      brand: 'CDSP Wear',
      tags: ['scarf', 'inactive', 'seasonal'],
      isFeatured: false,
      isActive: false,
    },
  ];
}

async function seedDev() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run development seed script when NODE_ENV=production.');
    process.exit(1);
  }

  const conn = await connectDB();
  if (!conn) {
    console.error('MONGODB_URI is required to run the development seed script.');
    process.exit(1);
  }

  try {
    const categoryBySlug = new Map();
    let categoriesCreated = 0;
    let categoriesSkipped = 0;

    for (const catData of SAMPLE_CATEGORIES) {
      let existing = await Category.findOne({ slug: catData.slug });
      if (!existing) {
        existing = await Category.create(catData);
        categoriesCreated += 1;
      } else {
        categoriesSkipped += 1;
      }
      categoryBySlug.set(existing.slug, existing._id);
    }

    const sampleProducts = buildSampleProducts(categoryBySlug);
    let productsCreated = 0;
    let productsSkipped = 0;

    for (const prodData of sampleProducts) {
      const existing = await Product.findOne({
        $or: [{ slug: prodData.slug }, { sku: prodData.sku }],
      });
      if (!existing) {
        await Product.create(prodData);
        productsCreated += 1;
      } else {
        productsSkipped += 1;
      }
    }

    console.log(
      `Development seed complete. Categories: ${categoriesCreated} created, ${categoriesSkipped} existing. Products: ${productsCreated} created, ${productsSkipped} existing.`
    );
  } finally {
    await mongoose.disconnect();
  }
}

seedDev().catch((error) => {
  console.error('Development seed failed:', error.message);
  process.exit(1);
});
