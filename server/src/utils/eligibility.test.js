import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEligibility } from './eligibility.js';

const opportunity = {
  eligibility: {
    departments: ['Computer Science'],
    minimumCgpa: 7,
    graduationYear: 2027,
    skills: ['React', 'Node.js'],
  },
};

test('matches department and skills without case sensitivity', () => {
  const result = checkEligibility({
    department: 'computer science',
    cgpa: 8.2,
    graduationYear: 2027,
    skills: ['react', 'Node.js'],
  }, opportunity);

  assert.deepEqual(result, {
    eligible: true,
    reasons: [],
    matchedSkills: ['react', 'node.js'],
    matchPercent: 100,
  });
});

test('returns actionable reasons when requirements are not met', () => {
  const result = checkEligibility({
    department: 'Design',
    cgpa: 6.5,
    graduationYear: 2026,
    skills: ['Figma'],
  }, opportunity);

  assert.equal(result.eligible, false);
  assert.equal(result.reasons.length, 4);
  assert.equal(result.matchPercent, 0);
});

test('matches required skills found in the uploaded resume text', () => {
  const result = checkEligibility({
    department: 'Computer Science',
    cgpa: 7.5,
    graduationYear: 2027,
    skills: [],
    resumeText: 'Built projects with React and Node.js.',
  }, opportunity);

  assert.equal(result.eligible, true);
  assert.deepEqual(result.matchedSkills, ['react', 'node.js']);
});
