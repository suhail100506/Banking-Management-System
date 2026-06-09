import express from 'express';
import {
  getNotifications,
  markRead,
  markAllRead
} from '../controllers/notificationController.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

router.use(verifyToken); // Protect all notification routes

// GET / -> Fetch own notifications
router.get('/', getNotifications);

// PATCH /read-all -> Mark all as read
router.patch('/read-all', markAllRead);

// PATCH /:id/read -> Mark single as read
router.patch('/:id/read', markRead);

export default router;
