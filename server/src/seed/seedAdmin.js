import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

const seedInitialAdmin = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || 'System Admin';

  if (!mongoUri) {
    console.error('Error: MONGO_URI environment variable is required.');
    process.exit(1);
  }
  if (!adminEmail || !adminPassword) {
    console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.');
    process.exit(1);
  }
  if (adminPassword.length < 6) {
    console.error('Error: ADMIN_PASSWORD must be at least 6 characters.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);

    const existingByEmail = await User.findOne({ email: adminEmail }).select('_id email role');
    if (existingByEmail) {
      console.log(`User already exists with email ${existingByEmail.email} (role: ${existingByEmail.role}). No changes made.`);
      return;
    }

    const existingAdmin = await User.findOne({ role: 'admin' }).select('_id email');
    if (existingAdmin) {
      console.log(`An admin account already exists (${existingAdmin.email}). Skipping duplicate admin creation.`);
      return;
    }

    const passwordHash = await User.hashPassword(adminPassword);
    const admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'admin',
      title: 'Administrator',
      isActive: true
    });

    console.log(`Initial Admin account created successfully: ${admin.email} (role: ${admin.role})`);
  } finally {
    await mongoose.connection.close();
  }
};

seedInitialAdmin().catch((err) => {
  console.error('Failed to seed initial admin:', err.message);
  process.exit(1);
});
