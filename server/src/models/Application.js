import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema({
  opportunity: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['applied', 'shortlisted', 'interview', 'selected', 'rejected'],
    default: 'applied',
  },
  resumeUrl: { type: String, required: true },
  interview: {
    scheduledAt: { type: Date, default: null },
    mode: { type: String, enum: ['Online', 'On-site'], default: null },
    location: { type: String, trim: true, maxlength: 500, default: '' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    scheduledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
}, { timestamps: true });

applicationSchema.index({ opportunity: 1, student: 1 }, { unique: true });

export default mongoose.model('Application', applicationSchema);
