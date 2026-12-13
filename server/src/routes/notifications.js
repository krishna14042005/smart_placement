import { Router } from 'express';
import Notification from '../models/Notification.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();
router.use(requireAuth);

router.get('/', asyncHandler(async (request, response) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: request.user.id }).sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ recipient: request.user.id, readAt: null }),
  ]);
  return response.json({ notifications, unreadCount });
}));

router.patch('/read-all', asyncHandler(async (request, response) => {
  await Notification.updateMany(
    { recipient: request.user.id, readAt: null },
    { $set: { readAt: new Date() } },
  );
  return response.json({ message: 'Notifications marked as read' });
}));

router.patch('/:notificationId/read', asyncHandler(async (request, response) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: request.params.notificationId, recipient: request.user.id },
    { $set: { readAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!notification) return response.status(404).json({ message: 'Notification not found' });
  return response.json({ notification });
}));

export default router;
