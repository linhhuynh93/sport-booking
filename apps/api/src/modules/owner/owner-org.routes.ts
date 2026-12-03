/** Tổ chức của chủ sân: danh sách/tạo tổ chức, cài đặt, thành viên */
import type { MyOrg, OrgPermissionCatalog } from '@sango/shared';
import { Router } from 'express';
import { badRequest, forbidden, notFound } from '../../lib/errors.js';
import { venuesRepository } from '../venues/venues.repository.js';
import { isSuperAdmin } from '../admin/admin-access.js';
import { requireFeature } from '../features/features.js';
import {
  ORG_PERMISSIONS,
  ROLE_PRESETS,
  memberAccessSchema,
  orgAccessRepository,
  orgRoleSchema,
} from './permissions.js';
import { idSchema, parse } from '../../lib/validation.js';
import { currentUser } from '../../middleware/auth.js';
import { organizationsRepository } from '../organizations/organizations.repository.js';
import {
  addMemberSchema,
  orgInputSchema,
  domainRecord,
  organizationsService,
  roleSchema,
} from '../organizations/organizations.service.js';
import { currentOrg, requirePerm } from './org-context.js';

/** Không cần ngữ cảnh tổ chức: liệt kê & tạo tổ chức */
export const ownerOrgsRouter = Router();

ownerOrgsRouter.get('/orgs', async (req, res) => {
  const user = currentUser(req);
  const list: MyOrg[] = isSuperAdmin(user)
    ? await queryAllOrgsForAdmin()
    : await organizationsRepository.listForUser(user.id);
  res.json(list);
});

ownerOrgsRouter.post('/orgs', async (req, res) => {
  const user = currentUser(req);
  if (user.role !== 'owner' && user.role !== 'admin') {
    forbidden('Chỉ tài khoản chủ sân mới tạo được tổ chức. Hãy đăng ký tài khoản chủ sân.');
  }
  res.json({ id: await organizationsService.create(user, parse(orgInputSchema, req.body)) });
});

async function queryAllOrgsForAdmin(): Promise<MyOrg[]> {
  return (await organizationsRepository.listAll()).map(
    ({ id, name, slug, logo_emoji, brand_color, status }) => ({
      id,
      name,
      slug,
      logo_emoji,
      brand_color,
      status,
      role: 'owner' as const,
    }),
  );
}

/** Trong ngữ cảnh tổ chức đang chọn */
export const ownerOrgRouter = Router();

ownerOrgRouter.get('/org', async (req, res) => {
  res.json(await organizationsService.detail(currentOrg(req)));
});

ownerOrgRouter.put('/org', requirePerm('org.settings'), async (req, res) => {
  await organizationsService.update(currentOrg(req).org, parse(orgInputSchema, req.body));
  res.json({ ok: true });
});

ownerOrgRouter.get('/org/domain', requirePerm('org.settings'), (req, res) => {
  res.json(domainRecord(currentOrg(req).org));
});

ownerOrgRouter.post(
  '/org/domain/verify',
  requireFeature('domain_verify'),
  requirePerm('org.settings'),
  async (req, res) => {
    res.json(await organizationsService.verifyDomain(currentOrg(req).org));
  },
);

ownerOrgRouter.get('/org/members', async (req, res) => {
  res.json(await organizationsRepository.members(currentOrg(req).org.id));
});

ownerOrgRouter.post('/org/members', requirePerm('members'), async (req, res) => {
  await organizationsService.addMember(currentOrg(req).org, parse(addMemberSchema, req.body));
  res.json({ ok: true });
});

ownerOrgRouter.put('/org/members/:userId', requirePerm('members'), async (req, res) => {
  const { role } = parse(roleSchema, req.body);
  await organizationsService.changeRole(currentOrg(req).org, parse(idSchema, req.params.userId), role);
  res.json({ ok: true });
});

ownerOrgRouter.get('/org/permissions', requirePerm('members'), async (req, res) => {
  const catalog: OrgPermissionCatalog = {
    permissions: ORG_PERMISSIONS,
    presets: ROLE_PRESETS,
    roles: await orgAccessRepository.roles(currentOrg(req).org.id),
  };
  res.json(catalog);
});

ownerOrgRouter.post('/org/roles', requirePerm('members'), async (req, res) => {
  res.json({
    id: await orgAccessRepository.createRole(currentOrg(req).org.id, parse(orgRoleSchema, req.body)),
  });
});

ownerOrgRouter.put('/org/roles/:id', requirePerm('members'), async (req, res) => {
  const id = parse(idSchema, req.params.id);
  await orgAccessRepository.updateRole(currentOrg(req).org.id, id, parse(orgRoleSchema, req.body));
  res.json({ ok: true });
});

ownerOrgRouter.delete('/org/roles/:id', requirePerm('members'), async (req, res) => {
  await orgAccessRepository.deleteRole(currentOrg(req).org.id, parse(idSchema, req.params.id));
  res.json({ ok: true });
});

/** Gán vai trò tuỳ chỉnh + giới hạn cụm sân cho thành viên (không áp dụng cho chủ) */
ownerOrgRouter.put('/org/members/:userId/access', requirePerm('members'), async (req, res) => {
  const { org } = currentOrg(req);
  const userId = parse(idSchema, req.params.userId);
  const role = await organizationsRepository.roleOf(org.id, userId);
  if (!role) return notFound('Không tìm thấy thành viên');
  if (role === 'owner') badRequest('Chủ tổ chức luôn có toàn quyền trên mọi cụm sân');
  await orgAccessRepository.setAccess(
    org.id,
    userId,
    parse(memberAccessSchema, req.body),
    await venuesRepository.idsByOrg(org.id),
  );
  res.json({ ok: true });
});

ownerOrgRouter.delete('/org/members/:userId', requirePerm('members'), async (req, res) => {
  await organizationsService.removeMember(currentOrg(req).org, parse(idSchema, req.params.userId));
  res.json({ ok: true });
});
