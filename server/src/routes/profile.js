import { Router } from 'express';
import User from '../models/User.js';
import { requireAuth, allowRoles } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { resumeUpload } from '../middleware/upload.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import { PDFParse } from 'pdf-parse';

const router = Router();
router.use(requireAuth, allowRoles('student'));
const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');

function profileResponse(user) {
  return {
    fullName: user.fullName,
    email: user.email,
    department: user.department,
    cgpa: user.cgpa,
    graduationYear: user.graduationYear,
    skills: user.skills,
    certifications: user.certifications,
    resumeUrl: user.resumeUrl ? '/api/profile/resume' : '',
  };
}

router.get('/', asyncHandler(async (request, response) => {
  const user = await User.findById(request.user.id);
  if (!user) return response.status(404).json({ message: 'Student profile not found' });
  return response.json({ profile: profileResponse(user) });
}));

router.patch('/', asyncHandler(async (request, response) => {
  const { department, cgpa, graduationYear, skills, certifications } = request.body;
  const updates = {};
  if (department !== undefined) updates.department = String(department).trim();
  if (cgpa !== undefined) updates.cgpa = cgpa === '' || cgpa === null ? null : Number(cgpa);
  if (graduationYear !== undefined) updates.graduationYear = graduationYear === '' || graduationYear === null ? null : Number(graduationYear);
  if (skills !== undefined) {
    updates.skills = Array.isArray(skills)
      ? skills.map((skill) => String(skill).trim()).filter(Boolean)
      : String(skills).split(',').map((skill) => skill.trim()).filter(Boolean);
  }
  if (certifications !== undefined) {
    if (!Array.isArray(certifications)) return response.status(400).json({ message: 'Certifications must be a list' });
    updates.certifications = certifications
      .filter((certificate) => certificate && typeof certificate.name === 'string' && certificate.name.trim())
      .map((certificate) => ({
        name: certificate.name.trim(),
        issuer: typeof certificate.issuer === 'string' ? certificate.issuer.trim() : '',
        issuedAt: certificate.issuedAt || null,
        credentialUrl: typeof certificate.credentialUrl === 'string' ? certificate.credentialUrl.trim() : '',
      }));
  }

  const user = await User.findByIdAndUpdate(request.user.id, updates, { returnDocument: 'after', runValidators: true });
  return response.json({ profile: profileResponse(user) });
}));

router.post('/resume', resumeUpload.single('resume'), asyncHandler(async (request, response) => {
  if (!request.file) return response.status(400).json({ message: 'Choose a PDF resume to upload' });

  let parser;
  let resumeText;
  try {
    parser = new PDFParse({ data: await fs.readFile(request.file.path) });
    const parsed = await parser.getText();
    resumeText = String(parsed.text || '').slice(0, 100000);
  } catch (error) {
    await fs.rm(request.file.path, { force: true });
    const parseError = new Error('Unable to read this PDF. Please upload a valid, text-based PDF resume.');
    parseError.status = 400;
    parseError.cause = error;
    throw parseError;
  } finally {
    await parser?.destroy();
  }

  const resumeUrl = request.file.filename;
  const user = await User.findByIdAndUpdate(
    request.user.id,
    { resumeUrl, resumeText },
    { returnDocument: 'after' },
  );
  return response.json({ resumeUrl: '/api/profile/resume', profile: profileResponse(user) });
}));

router.get('/resume', asyncHandler(async (request, response) => {
  const user = await User.findById(request.user.id).select('resumeUrl');
  if (!user?.resumeUrl) return response.status(404).json({ message: 'No resume has been uploaded' });
  return response.sendFile(path.resolve(uploadDirectory, user.resumeUrl), {
    headers: { 'Content-Type': 'application/pdf' },
  });
}));

export default router;
