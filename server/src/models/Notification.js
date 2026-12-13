import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  link: { type: String, enum: ['applications', 'opportunities', 'manage'], default: 'applications' },
  readAt: { type: Date, default: null },
  emailStatus: {
    type: String,
    enum: ['not-configured', 'sent', 'failed'],
    default: 'not-configured',
  },
}, { timestamps: true });

notificationSchema.index({ recipient: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
