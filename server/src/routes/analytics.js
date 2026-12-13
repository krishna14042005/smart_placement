import { Router } from 'express';
import User from '../models/User.js';
import Opportunity from '../models/Opportunity.js';
import Application from '../models/Application.js';
import { requireAuth, allowRoles } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { checkEligibility } from '../utils/eligibility.js';

const router = Router();
router.use(requireAuth, allowRoles('admin'));

router.get('/', asyncHandler(async (_request, response) => {
  const [studentCount, companies, opportunities, applications, selectedStudents, studentProfiles, openOpportunities] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'recruiter' }),
    Opportunity.countDocuments({ status: 'open', deadline: { $gt: new Date() } }),
    Application.countDocuments(),
    Application.distinct('student', { status: 'selected' }),
    User.find({ role: 'student' }).select('+resumeText').lean(),
    Opportunity.find({ status: 'open', deadline: { $gt: new Date() } }).lean(),
  ]);
  const selected = selectedStudents.length;
  const eligibleStudents = studentProfiles.filter((student) => (
    openOpportunities.some((opportunity) => checkEligibility(student, opportunity).eligible)
  )).length;

  return response.json({
    stats: {
      students: studentCount,
      eligibleStudents,
      companies,
      opportunities,
      applications,
      selected,
      placementRate: studentCount ? Math.round((selected / studentCount) * 100) : 0,
    },
  });
}));

export default router;
