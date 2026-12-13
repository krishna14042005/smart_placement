import mongoose from 'mongoose';

const opportunitySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  companyName: { type: String, required: true, trim: true, maxlength: 120 },
  type: { type: String, enum: ['Internship', 'Full-time'], required: true },
  location: { type: String, required: true, trim: true, maxlength: 120 },
  workMode: { type: String, enum: ['On-site', 'Hybrid', 'Remote'], default: 'On-site' },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  salary: { type: String, trim: true, default: 'Not specified', maxlength: 80 },
  salaryMin: { type: Number, min: 0, default: null },
  eligibility: {
    departments: { type: [String], default: [] },
    minimumCgpa: { type: Number, min: 0, max: 10, default: 0 },
    graduationYear: { type: Number, min: 2000, max: 2100, default: null },
    skills: { type: [String], default: [] },
  },
  deadline: { type: Date, required: true },
  status: { type: String, enum: ['open', 'closed'], default: 'open' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

export default mongoose.model('Opportunity', opportunitySchema);
