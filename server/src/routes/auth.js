import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

function publicUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    companyName: user.companyName,
    department: user.department,
    cgpa: user.cgpa,
    graduationYear: user.graduationYear,
    skills: user.skills,
    resumeUrl: user.resumeUrl ? '/api/profile/resume' : '',
  };
}

function issueToken(user) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

router.post('/register', asyncHandler(async (request, response) => {
  const { fullName, email, password, role = 'student', companyName = '' } = request.body;
  if (typeof fullName !== 'string' || !fullName.trim()
    || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    || typeof password !== 'string') {
    return response.status(400).json({ message: 'Name, email, and password are required' });
  }
  if (password.length < 8) {
    return response.status(400).json({ message: 'Password must be at least 8 characters' });
  }
  if (!['student', 'recruiter'].includes(role)) {
    return response.status(400).json({ message: 'Choose a student or recruiter account' });
  }
  if (role === 'recruiter' && (typeof companyName !== 'string' || !companyName.trim())) {
    return response.status(400).json({ message: 'Company name is required for recruiter accounts' });
  }

  const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
  if (existingUser) return response.status(409).json({ message: 'An account with this email already exists' });

  let user;
  try {
    user = await User.create({ fullName, email, password, role, companyName });
  } catch (error) {
    if (error.code === 11000) return response.status(409).json({ message: 'An account with this email already exists' });
    throw error;
  }
  return response.status(201).json({ token: issueToken(user), user: publicUser(user) });
}));

router.post('/login', asyncHandler(async (request, response) => {
  const { email, password } = request.body;
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    || typeof password !== 'string' || !password) {
    return response.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return response.status(401).json({ message: 'Email or password is incorrect' });
  }

  return response.json({ token: issueToken(user), user: publicUser(user) });
}));

router.get('/me', requireAuth, asyncHandler(async (request, response) => {
  const user = await User.findById(request.user.id);
  if (!user) return response.status(401).json({ message: 'Account not found. Sign in again.' });
  return response.json({ user: publicUser(user) });
}));

export default router;
