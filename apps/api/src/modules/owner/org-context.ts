/** Ngữ cảnh tổ chức cho mọi API /owner/*: tổ chức đang làm việc + vai trò của người dùng trong đó */
import type { OrgPermission, OrgRole, Organization } from '@sango/shared';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { forbidden, notFound } from '../../lib/errors.js';
import { currentUser } from '../../middleware/auth.js';
import { organizationsRepository } from '../organizations/organizations.repository.js';
import { resolveAccess } from './permissions.js';
import { isSuperAdmin } from '../admin/admin-access.js';

export interface OrgContext {
  org: Organization;
  role: OrgRole;
  roleName: string;
  permissions: ReadonlySet<OrgPermission>;
  /** Cụm sân được phép (null = mọi cụm sân của tổ chức) */
  venueScope: number[] | null;
}

/** Đọc header X-Org-Id (thiếu thì lấy tổ chức đầu tiên), kiểm tra quyền thành viên */
export async function orgContext(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const user = currentUser(req);
  const requested = Number(req.get('x-org-id')) || undefined;
  const memberships = await organizationsRepository.listForUser(user.id);
  const membership = requested ? memberships.find((m) => m.id === requested) : memberships[0];

  let role: OrgRole | undefined = membership?.role;
  let orgId = membership?.id;
  // admin nền tảng thao tác được trên mọi tổ chức với quyền chủ
  if (!membership && isSuperAdmin(user) && requested) {
    role = 'owner';
    orgId = requested;
  }
  if (!orgId || !role) {
    if (requested) forbidden('Bạn không phải thành viên của tổ chức này');
    forbidden('Bạn chưa thuộc tổ chức chủ sân nào');
  }
  const org = await organizationsRepository.findById(orgId);
  if (!org) return notFound('Không tìm thấy tổ chức');
  if (org.status !== 'active' && user.role !== 'admin')
    forbidden('Tổ chức đang bị tạm khoá, vui lòng liên hệ SanGo');

  const access = await resolveAccess(org.id, user.id, role);
  req.orgContext = {
    org,
    role,
    roleName: access.roleName,
    permissions: new Set(access.permissions),
    venueScope: access.venueScope,
  };
  next();
}

export function currentOrg(req: Request): OrgContext {
  if (!req.orgContext) forbidden('Thiếu ngữ cảnh tổ chức');
  return req.orgContext;
}

/** Chỉ cho phép các vai trò trong tổ chức được liệt kê */
export function requireOrgRole(...roles: OrgRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!roles.includes(currentOrg(req).role)) forbidden('Vai trò của bạn trong tổ chức không có quyền này');
    next();
  };
}

/** Chỉ chủ tổ chức (quản lý thành viên, gói dịch vụ) */
export const ownerOnly = requireOrgRole('owner');

export const hasPerm = (ctx: OrgContext, permission: OrgPermission): boolean =>
  ctx.permissions.has(permission);

/** Cần ít nhất 1 trong các quyền (phân quyền chi tiết – xem docs/PHAN_QUYEN.md) */
export function requirePerm(...permissions: OrgPermission[]): RequestHandler {
  return (req, _res, next) => {
    const ctx = currentOrg(req);
    if (!permissions.some((p) => ctx.permissions.has(p)))
      forbidden('Bạn chưa được giao quyền này trong tổ chức');
    next();
  };
}
