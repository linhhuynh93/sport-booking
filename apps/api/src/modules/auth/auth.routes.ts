import type { MeResponse } from '@sango/shared';
import { Router } from 'express';
import { parse } from '../../lib/validation.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { rateLimit } from '../../middleware/rate-limit.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { organizationsRepository } from '../organizations/organizations.repository.js';
import { adminPermissionsOf } from '../admin/admin-access.js';
import { corporateService } from '../corporate/corporate.js';
import { toPublicUser, usersRepository } from '../users/users.repository.js';
import { authService, loginSchema, registerSchema, updateProfileSchema } from './auth.service.js';

const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Bạn thử đăng nhập quá nhiều lần, vui lòng thử lại sau 10 phút',
  key: (ip, body) => {
    const phone = (body as { phone?: unknown } | undefined)?.phone;
    return `${ip}:${typeof phone === 'string' ? phone : ''}`;
  },
});

export const authRouter = Router();

authRouter.post('/auth/register', async (req, res) => {
  res.json(await authService.register(parse(registerSchema, req.body)));
});

authRouter.post('/auth/login', loginLimiter, async (req, res) => {
  res.json(await authService.login(parse(loginSchema, req.body)));
});

authRouter.post('/auth/logout', requireAuth(), async (req, res) => {
  if (req.token) await usersRepository.deleteSession(req.token);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth(), async (req, res) => {
  const user = currentUser(req);
  const body: MeResponse = {
    user: toPublicUser(user),
    unread: await notificationsService.unreadCount(user.id),
    orgs: await organizationsRepository.listForUser(user.id),
    corporate: await corporateService.myAccount(user.id),
    admin_permissions: await adminPermissionsOf(user),
  };
  res.json(body);
});

authRouter.put('/me', requireAuth(), async (req, res) => {
  res.json({ user: await authService.updateProfile(currentUser(req), parse(updateProfileSchema, req.body)) });
});
