import type { Role } from '@sango/shared';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { forbidden, unauthorized } from '../lib/errors.js';
import { usersRepository, type UserRow } from '../modules/users/users.repository.js';

/** Đọc token Bearer, gắn req.user nếu hợp lệ (không bắt buộc đăng nhập) */
export async function attachUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization ?? '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7);
    const user = await usersRepository.findByToken(token);
    req.token = token;
    if (user?.status === 'active') req.user = user;
  }
  next();
}

/** Bắt buộc đăng nhập; nếu truyền roles thì chỉ cho các vai trò đó (admin luôn được phép) */
export function requireAuth(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) unauthorized();
    const allowed = roles.length === 0 || roles.includes(req.user.role) || req.user.role === 'admin';
    if (!allowed) forbidden(roles.includes('owner') ? 'Chỉ dành cho chủ sân' : 'Chỉ dành cho quản trị viên');
    next();
  };
}

/** Lấy user đã xác thực trong handler sau requireAuth */
export function currentUser(req: Request): UserRow {
  if (!req.user) unauthorized();
  return req.user;
}
