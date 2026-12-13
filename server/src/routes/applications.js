import { Router } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Application from '../models/Application.js';
import Opportunity from '../models/Opportunity.js';
import User from '../models/User.js';
import { requireAuth, allowRoles } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { checkEligibility } from '../utils/eligibility.js';
import { createNotification } from '../services/notifications.js';

const router = Router();
const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
router.use(requireAuth);

router.post('/:opportunityId', allowRoles('student'), asyncHandler(async (request, response) => {
  const [opportunity, student] = await Promise.all([
    Opportunity.findById(request.params.opportunityId).populate('createdBy', 'email'),
    User.findById(request.user.id).select('+resumeText'),
  ]);
  if (!student) return response.status(401).json({ message: 'Student account not found. Sign in again.' });
  if (!opportunity || opportunity.status !== 'open' || opportunity.deadline <= new Date()) {
    return response.status(404).json({ message: 'This opportunity is no longer available' });
  }

  const eligibility = checkEligibility(student, opportunity);
  if (!eligibility.eligible) {
    return response.status(400).json({ message: eligibility.reasons.join(' ') });
  }
  if (!student.resumeUrl) {
    return response.status(400).json({ message: 'Upload a PDF resume to your profile before applying' });
  }

  try {
    const application = await Application.create({
      opportunity: opportunity._id,
      student: student._id,
      resumeUrl: student.resumeUrl,
    });
    await createNotification({
      recipient: opportunity.createdBy._id,
      email: opportunity.createdBy.email,
      title: 'New candidate application',
      message: `${student.fullName} applied for ${opportunity.title}.`,
      link: 'applications',
    });
    return response.status(201).json({ application });
  } catch (error) {
    if (error.code === 11000) return response.status(409).json({ message: 'You have already applied to this opportunity' });
    throw error;
  }
}));

router.get('/mine', allowRoles('student'), asyncHandler(async (request, response) => {
  const applications = await Application.find({ student: request.user.id })
    .populate('opportunity', 'title companyName type location deadline')
    .sort({ createdAt: -1 });
  return response.json({ applications });
}));

router.get('/managed', allowRoles('recruiter', 'admin'), asyncHandler(async (request, response) => {
  const opportunities = await Opportunity.find(request.user.role === 'admin' ? {} : { createdBy: request.user.id }).select('_id');
  const applications = await Application.find({ opportunity: { $in: opportunities.map(({ _id }) => _id) } })
    .populate('student', 'fullName email department cgpa graduationYear skills certifications')
    .populate('opportunity', 'title companyName type')
    .sort({ createdAt: -1 });
  return response.json({ applications });
}));

router.put('/:applicationId/interview', allowRoles('recruiter', 'admin'), asyncHandler(async (request, response) => {
  const { scheduledAt, mode, location, notes = '' } = request.body;
  const interviewDate = new Date(scheduledAt);
  if (Number.isNaN(interviewDate.getTime()) || interviewDate <= new Date()) {
    return response.status(400).json({ message: 'Choose a future interview date and time' });
  }
  if (!['Online', 'On-site'].includes(mode) || typeof location !== 'string' || !location.trim()) {
    return response.status(400).json({ message: 'Choose an interview mode and provide its link or location' });
  }

  const application = await Application.findById(request.params.applicationId).populate('opportunity', 'createdBy title companyName');
  if (!application) return response.status(404).json({ message: 'Application not found' });
  if (request.user.role !== 'admin' && application.opportunity.createdBy.toString() !== request.user.id) {
    return response.status(403).json({ message: 'You can only schedule interviews for your own opportunities' });
  }

  application.status = 'interview';
  application.interview = {
    scheduledAt: interviewDate,
    mode,
    location: location.trim(),
    notes: String(notes).trim(),
    scheduledBy: request.user.id,
  };
  await application.save();

  const student = await User.findById(application.student).select('email fullName');
  if (!student) return response.status(404).json({ message: 'Student account not found' });
  await createNotification({
    recipient: application.student,
    email: student.email,
    title: 'Interview scheduled',
    message: `Your interview for ${application.opportunity.title} is scheduled for ${interviewDate.toLocaleString()}.`,
    link: 'applications',
  });
  return response.json({ application });
}));

router.get('/:applicationId/resume', allowRoles('student', 'recruiter', 'admin'), asyncHandler(async (request, response) => {
  const application = await Application.findById(request.params.applicationId).populate('opportunity', 'createdBy');
  if (!application) return response.status(404).json({ message: 'Application not found' });
  const isOwner = application.student.toString() === request.user.id;
  const isRecruiter = request.user.role === 'recruiter'
    && application.opportunity.createdBy.toString() === request.user.id;
  if (!isOwner && !isRecruiter && request.user.role !== 'admin') {
    return response.status(403).json({ message: 'You do not have permission to view this resume' });
  }

  if (!application.resumeUrl) return response.status(404).json({ message: 'No resume is available' });
  return response.sendFile(path.resolve(uploadDirectory, application.resumeUrl), {
    headers: { 'Content-Type': 'application/pdf' },
  });
}));

router.patch('/:applicationId/status', allowRoles('recruiter', 'admin'), asyncHandler(async (request, response) => {
  const allowedStatuses = ['shortlisted', 'interview', 'selected', 'rejected'];
  if (!allowedStatuses.includes(request.body.status)) {
    return response.status(400).json({ message: `Status must be one of: ${allowedStatuses.join(', ')}` });
  }

  const application = await Application.findById(request.params.applicationId).populate('opportunity', 'createdBy');
  if (!application) return response.status(404).json({ message: 'Application not found' });
  if (request.user.role !== 'admin' && application.opportunity.createdBy.toString() !== request.user.id) {
    return response.status(403).json({ message: 'You can only update applicants for your own opportunities' });
  }

  application.status = request.body.status;
  await application.save();
  const student = await User.findById(application.student).select('email');
  if (!student) return response.status(404).json({ message: 'Student account not found' });
  await createNotification({
    recipient: application.student,
    email: student.email,
    title: 'Application status updated',
    message: `Your application status for ${application.opportunity.title} is now ${request.body.status}.`,
    link: 'applications',
  });
  return response.json({ application });
}));

export default router;
