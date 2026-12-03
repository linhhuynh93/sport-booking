import { Router } from 'express';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { notificationsService } from './notifications.service.js';

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth());

notificationsRouter.get('/', async (req, res) => {
  res.json(await notificationsService.list(currentUser(req).id));
});

notificationsRouter.post('/read-all', async (req, res) => {
  await notificationsService.markAllRead(currentUser(req).id);
  res.json({ ok: true });
});
