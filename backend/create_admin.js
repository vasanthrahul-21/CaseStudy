import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { User } from './models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const email = 'vasanthvijay2114@gmail.com';
    const password = 'Test@123';
    const passwordHash = await User.hashPassword(password);

    const admin = await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      {
        name: 'Vasanth Vijay (Super Admin)',
        email: email.toLowerCase(),
        phone: '+91-98765-43210',
        passwordHash,
        role: 'ADMIN',
        status: 'VERIFIED',
        verifiedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    console.log('✅ Admin user created/updated successfully:');
    console.log({
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      status: admin.status,
    });
    process.exit(0);
  } catch (err) {
    console.error('Error creating admin:', err);
    process.exit(1);
  }
}

createAdmin();
