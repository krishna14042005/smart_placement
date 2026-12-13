import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { connectDatabase } from '../config/database.js';

const [email, password, ...nameParts] = process.argv.slice(2);
const fullName = nameParts.join(' ').trim();

if (!email || !password || !fullName || password.length < 8) {
  console.error('Usage: npm run create-admin --workspace server -- <email> <password:8+ chars> <full name>');
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) throw new Error('An account with this email already exists');
    await User.create({ email, password, fullName, role: 'admin' });
    console.log(`Created admin account for ${email}`);
  } catch (error) {
    console.error('Unable to create admin account:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
