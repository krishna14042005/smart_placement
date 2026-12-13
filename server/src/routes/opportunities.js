import { Router } from 'express';
import Opportunity from '../models/Opportunity.js';
import User from '../models/User.js';
import Application from '../models/Application.js';
import { requireAuth, allowRoles, optionalAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { checkEligibility } from '../utils/eligibility.js';
import { createNotification } from '../services/notifications.js';

const router = Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeOpportunityInput(body, companyName) {
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(body.deadline || '')
    ? new Date(`${body.deadline}T23:59:59.999Z`)
    : new Date(body.deadline);
  if (typeof body.title !== 'string' || !body.title.trim()
    || typeof body.description !== 'string' || !body.description.trim()
    || typeof body.location !== 'string' || !body.location.trim()
    || Number.isNaN(deadline.getTime())) {
    const error = new Error('Title, description, location, and a valid deadline are required');
    error.status = 400;
    throw error;
  }
  if (deadline <= new Date()) {
    const error = new Error('Deadline must be in the future');
    error.status = 400;
    throw error;
  }

  return {
    title: body.title.trim(),
    companyName,
    type: body.type,
    location: body.location.trim(),
    workMode: body.workMode,
    description: body.description.trim(),
    salary: body.salary?.trim() || (body.salaryMin ? `₹${Number(body.salaryMin).toLocaleString()}+ / month` : 'Not specified'),
    salaryMin: body.salaryMin === '' || body.salaryMin == null ? null : Number(body.salaryMin),
    eligibility: {
      departments: Array.isArray(body.departments) ? body.departments : String(body.departments || '').split(',').map((item) => item.trim()).filter(Boolean),
      minimumCgpa: Number(body.minimumCgpa || 0),
      graduationYear: body.graduationYear ? Number(body.graduationYear) : null,
      skills: Array.isArray(body.skills) ? body.skills : String(body.skills || '').split(',').map((item) => item.trim()).filter(Boolean),
    },
    deadline,
  };
}

router.get('/', optionalAuth, asyncHandler(async (request, response) => {
  const filters = { status: 'open', deadline: { $gt: new Date() } };
  if (request.query.type && ['Internship', 'Full-time'].includes(request.query.type)) filters.type = request.query.type;
  if (request.query.company) filters.companyName = { $regex: escapeRegex(String(request.query.company).trim().slice(0, 100)), $options: 'i' };
  if (request.query.location) filters.location = { $regex: escapeRegex(String(request.query.location).trim().slice(0, 100)), $options: 'i' };
  if (request.query.skills) {
    const skills = String(request.query.skills).split(',').map((skill) => skill.trim()).filter(Boolean).slice(0, 10);
    if (skills.length) filters['eligibility.skills'] = { $all: skills.map((skill) => new RegExp(`^${escapeRegex(skill)}$`, 'i')) };
  }
  if (request.query.minSalary && Number.isFinite(Number(request.query.minSalary))) {
    filters.salaryMin = { $gte: Number(request.query.minSalary) };
  }
  if (request.query.search) {
    const search = escapeRegex(String(request.query.search).trim().slice(0, 100));
    filters.$or = [
      { title: { $regex: search, $options: 'i' } },
      { companyName: { $regex: search, $options: 'i' } },
      { location: { $regex: search, $options: 'i' } },
    ];
  }

  const opportunities = await Opportunity.find(filters).sort({ createdAt: -1 }).limit(100).lean();
  if (request.user?.role === 'student') {
    const student = await User.findById(request.user.id).select('+resumeText').lean();
    if (!student) return response.status(401).json({ message: 'Student account not found. Sign in again.' });
    return response.json({
      opportunities: opportunities.map((opportunity) => ({
        ...opportunity,
        eligibilityResult: checkEligibility(student, opportunity),
      })),
    });
  }
  return response.json({ opportunities });
}));

router.post('/', requireAuth, allowRoles('recruiter', 'admin'), asyncHandler(async (request, response) => {
  const user = await User.findById(request.user.id);
  const companyName = request.user.role === 'admin'
    ? request.body.companyName?.trim() || 'Campus Hiring Office'
    : user.companyName;
  const data = normalizeOpportunityInput(request.body, companyName);
  const opportunity = await Opportunity.create({ ...data, createdBy: user._id });
  const students = await User.find({ role: 'student' }).select('+resumeText').lean();
  const matchingStudents = students.filter((student) => checkEligibility(student, opportunity).eligible);
  await Promise.all(matchingStudents.map((student) => createNotification({
    recipient: student._id,
    email: student.email,
    title: 'A new opportunity matches your profile',
    message: `${opportunity.title} at ${opportunity.companyName} is accepting applications.`,
    link: 'opportunities',
  })));
  return response.status(201).json({ opportunity });
}));

router.get('/mine', requireAuth, allowRoles('recruiter', 'admin'), asyncHandler(async (request, response) => {
  const query = request.user.role === 'admin' ? {} : { createdBy: request.user.id };
  const opportunities = await Opportunity.find(query).sort({ createdAt: -1 });
  return response.json({ opportunities });
}));

router.get('/:id', asyncHandler(async (request, response) => {
  const opportunity = await Opportunity.findById(request.params.id);
  if (!opportunity) return response.status(404).json({ message: 'Opportunity not found' });
  return response.json({ opportunity });
}));

router.patch('/:id', requireAuth, allowRoles('recruiter', 'admin'), asyncHandler(async (request, response) => {
  const opportunity = await Opportunity.findById(request.params.id);
  if (!opportunity) return response.status(404).json({ message: 'Opportunity not found' });
  if (request.user.role !== 'admin' && opportunity.createdBy.toString() !== request.user.id) {
    return response.status(403).json({ message: 'You can only manage your own opportunities' });
  }

  const opportunityFields = ['title', 'type', 'location', 'workMode', 'description', 'salary', 'salaryMin', 'departments', 'minimumCgpa', 'graduationYear', 'skills', 'deadline'];
  const hasOpportunityUpdates = opportunityFields.some((field) => request.body[field] !== undefined);
  if (hasOpportunityUpdates) {
    const user = await User.findById(request.user.id);
    const companyName = request.user.role === 'admin'
      ? request.body.companyName?.trim() || opportunity.companyName
      : user.companyName;
    const mergedFields = {
      title: opportunity.title,
      type: opportunity.type,
      location: opportunity.location,
      workMode: opportunity.workMode,
      description: opportunity.description,
      salary: opportunity.salary,
      salaryMin: opportunity.salaryMin,
      departments: opportunity.eligibility.departments,
      minimumCgpa: opportunity.eligibility.minimumCgpa,
      graduationYear: opportunity.eligibility.graduationYear,
      skills: opportunity.eligibility.skills,
      deadline: opportunity.deadline,
      ...request.body,
    };
    Object.assign(opportunity, normalizeOpportunityInput(mergedFields, companyName));
  }
  if (request.body.status !== undefined) {
    if (!['open', 'closed'].includes(request.body.status)) {
      return response.status(400).json({ message: 'Status must be open or closed' });
    }
    if (request.body.status === 'open' && opportunity.deadline <= new Date()) {
      return response.status(400).json({ message: 'Update the deadline before reopening an expired opportunity' });
    }
    opportunity.status = request.body.status;
  }
  await opportunity.save();
  return response.json({ opportunity });
}));

router.delete('/:id', requireAuth, allowRoles('recruiter', 'admin'), asyncHandler(async (request, response) => {
  const opportunity = await Opportunity.findById(request.params.id);
  if (!opportunity) return response.status(404).json({ message: 'Opportunity not found' });
  if (request.user.role !== 'admin' && opportunity.createdBy.toString() !== request.user.id) {
    return response.status(403).json({ message: 'You can only manage your own opportunities' });
  }

  await Application.deleteMany({ opportunity: opportunity._id });
  await opportunity.deleteOne();
  return response.status(204).end();
}));

export default router;
