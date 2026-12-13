import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['student', 'recruiter', 'admin'], default: 'student' },
  companyName: { type: String, trim: true, maxlength: 120, default: '' },
  department: { type: String, trim: true, default: '' },
  cgpa: { type: Number, min: 0, max: 10, default: null },
  graduationYear: { type: Number, min: 2000, max: 2100, default: null },
  skills: { type: [String], default: [] },
  certifications: {
    type: [{
      name: { type: String, required: true, trim: true, maxlength: 120 },
      issuer: { type: String, trim: true, maxlength: 120, default: '' },
      issuedAt: { type: Date, default: null },
      credentialUrl: { type: String, trim: true, maxlength: 500, default: '' },
    }],
    default: [],
  },
  resumeUrl: { type: String, default: '' },
  resumeText: { type: String, default: '', select: false, maxlength: 100000 },
}, { timestamps: true });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model('User', userSchema);
