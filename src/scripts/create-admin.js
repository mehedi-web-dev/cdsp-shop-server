import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '../config/db.js';
import User from '../models/user.model.js';

const adminProvisionSchema = z.object({
  name: z
    .string({ error: 'Admin name is required' })
    .trim()
    .min(2, 'Admin name must be at least 2 characters')
    .max(100, 'Admin name must be at most 100 characters'),
  email: z
    .string({ error: 'Admin email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z
    .string({ error: 'Admin password is required' })
    .min(8, 'Admin password must be at least 8 characters')
    .max(128, 'Admin password must be at most 128 characters'),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
});

async function resolveCredentials() {
  let name = process.env.ADMIN_NAME;
  let email = process.env.ADMIN_EMAIL;
  let password = process.env.ADMIN_PASSWORD;
  let phone = process.env.ADMIN_PHONE || '';

  if ((!name || !email || !password) && input.isTTY) {
    const rl = createInterface({ input, output });
    try {
      if (!name) name = await rl.question('Admin Name: ');
      if (!email) email = await rl.question('Admin Email: ');
      if (!password) password = await rl.question('Admin Password (min 8 chars): ');
      if (!phone) phone = await rl.question('Admin Phone (optional): ');
    } finally {
      rl.close();
    }
  }

  return adminProvisionSchema.parse({ name, email, password, phone });
}

async function createAdmin() {
  const credentials = await resolveCredentials();

  const conn = await connectDB();
  if (!conn) {
    console.error('MONGODB_URI is required to provision an admin account.');
    process.exit(1);
  }

  try {
    const existing = await User.findOne({ email: credentials.email }).select('_id role');
    if (existing) {
      console.error(
        `Refusing duplicate creation: an account with email ${credentials.email} already exists.`
      );
      process.exitCode = 1;
      return;
    }

    const admin = await User.create({
      name: credentials.name,
      email: credentials.email,
      password: credentials.password,
      phone: credentials.phone || '',
      role: 'admin',
      isActive: true,
    });

    console.log(
      `Admin account provisioned successfully: ${admin.email} (id: ${admin._id})`
    );
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin().catch((error) => {
  if (error instanceof z.ZodError) {
    console.error('Validation error:', error.issues.map((i) => i.message).join('; '));
  } else {
    console.error('Failed to provision admin:', error.message);
  }
  process.exit(1);
});
