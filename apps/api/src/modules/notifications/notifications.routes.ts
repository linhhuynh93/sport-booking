import { Router } from 'express';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { notificationsService } from './notifications.service.js';

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth());

notificationsRouter.get('/', (req, res) => {
  res.json(notificationsService.list(currentUser(req).id));
});

notificationsRouter.post('/read-all', (req, res) => {
  notificationsService.markAllRead(currentUser(req).id);
  res.json({ ok: true });
});
