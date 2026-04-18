import mongoose from 'mongoose';
import { Role, DEFAULT_ROLES } from '../models/Role';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tor-db';

export const connectDB = async (): Promise<typeof mongoose> => {
  try {
    console.log(`🔄 Connecting to MongoDB: ${MONGODB_URI}`);

    const conn = await mongoose.connect(MONGODB_URI);

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);

    // Seed default roles if needed
    await seedRoles();

    return conn;
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    throw error;
  }
};

const seedRoles = async () => {
  try {
    const roleCount = await Role.countDocuments();

    if (roleCount === 0) {
      console.log('📝 Seeding default roles...');
      await Role.insertMany(DEFAULT_ROLES);
      console.log('✅ Default roles seeded');
    }
  } catch (error) {
    console.error('⚠️ Error seeding roles:', error);
  }
};

export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    console.log('✅ MongoDB disconnected');
  } catch (error) {
    console.error('❌ Error disconnecting from MongoDB:', error);
    throw error;
  }
};
