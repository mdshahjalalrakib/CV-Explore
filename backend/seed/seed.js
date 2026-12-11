/**
 * Seed the database with sample data.
 *   npm run seed            → only fills empty collections
 *   npm run seed -- --fresh → replaces jobs, templates and experts
 *   npm run seed -- --admin admin@example.com 'StrongPass123' → also creates an admin user
 */
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const seedAll = require('./seedData');
const User = require('../models/User');

(async () => {
  try {
    await connectDB(process.env.MONGO_URI);
    const args = process.argv.slice(2);
    const result = await seedAll({ fresh: args.includes('--fresh') });
    console.log('🌱 Seeded:', Object.keys(result).length ? result : 'nothing (collections already have data)');
    const i = args.indexOf('--admin');
    if (i >= 0) {
      const [email, password] = [args[i + 1], args[i + 2]];
      if (!email || !password) throw new Error('Usage: --admin <email> <password>');
      let user = await User.findOne({ email });
      if (!user) user = new User({ name: 'Admin', email, password });
      user.role = 'admin';
      await user.save();
      console.log(`👑 Admin ready: ${email}`);
    }
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
