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

authRouter.post('/auth/register', (req, res) => {
  res.json(authService.register(parse(registerSchema, req.body)));
});

authRouter.post('/auth/login', loginLimiter, (req, res) => {
  res.json(authService.login(parse(loginSchema, req.body)));
});

authRouter.post('/auth/logout', requireAuth(), (req, res) => {
  if (req.token) usersRepository.deleteSession(req.token);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth(), (req, res) => {
  const user = currentUser(req);
  const body: MeResponse = {
    user: toPublicUser(user),
    unread: notificationsService.unreadCount(user.id),
    orgs: organizationsRepository.listForUser(user.id),
    corporate: corporateService.myAccount(user.id),
    admin_permissions: adminPermissionsOf(user),
  };
  res.json(body);
});

authRouter.put('/me', requireAuth(), (req, res) => {
  res.json({ user: authService.updateProfile(currentUser(req), parse(updateProfileSchema, req.body)) });
});
