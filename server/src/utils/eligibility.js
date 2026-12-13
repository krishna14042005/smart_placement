function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

export function checkEligibility(student, opportunity) {
  const requirements = opportunity.eligibility || {};
  const reasons = [];
  const departments = requirements.departments || [];
  const requiredSkills = (requirements.skills || []).map(normalize);
  const studentSkills = (student.skills || []).map(normalize);
  const resumeText = normalize(student.resumeText);
  const matchedSkills = requiredSkills.filter((skill) => (
    studentSkills.includes(skill) || resumeText.includes(skill)
  ));
  const missingSkills = requiredSkills.filter((skill) => !matchedSkills.includes(skill));

  if (departments.length && !departments.some((department) => normalize(department) === normalize(student.department))) {
    reasons.push('Your department does not match this opportunity.');
  }
  if (requirements.minimumCgpa > 0 && (student.cgpa == null || student.cgpa < requirements.minimumCgpa)) {
    reasons.push(`A CGPA of ${requirements.minimumCgpa} or above is required.`);
  }
  if (requirements.graduationYear && Number(student.graduationYear) !== Number(requirements.graduationYear)) {
    reasons.push(`Graduation year ${requirements.graduationYear} is required.`);
  }
  if (missingSkills.length) {
    reasons.push(`Add or show these required skills on your profile or resume: ${missingSkills.join(', ')}.`);
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    matchedSkills,
    matchPercent: requiredSkills.length ? Math.round((matchedSkills.length / requiredSkills.length) * 100) : 100,
  };
}
