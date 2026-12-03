/** Admin: quản lý tổ chức chủ sân */
import type { AdminOrg } from '@sango/shared';
import { Router } from 'express';
import { queryAll } from '../../db/connection.js';
import { notFound } from '../../lib/errors.js';
import { currentMonth } from '../../lib/time.js';
import { idSchema, parse } from '../../lib/validation.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { organizationsRepository } from '../organizations/organizations.repository.js';
import { orgStatusSchema } from '../organizations/organizations.service.js';
import { effectivePlan } from '../billing/billing.catalog.js';

export const adminOrgsRouter = Router();

adminOrgsRouter.get('/orgs', async (_req, res) => {
  const rows = await queryAll<AdminOrg>(
    `SELECT o.*,
         (SELECT COUNT(*) FROM venues v WHERE v.organization_id = o.id) AS venue_count,
         (SELECT COUNT(*) FROM organization_members m WHERE m.organization_id = o.id) AS member_count,
         (SELECT u.name FROM organization_members m JOIN users u ON u.id = m.user_id
            WHERE m.organization_id = o.id AND m.role = 'owner' ORDER BY m.created_at LIMIT 1) AS owner_name,
         (SELECT u.phone FROM organization_members m JOIN users u ON u.id = m.user_id
            WHERE m.organization_id = o.id AND m.role = 'owner' ORDER BY m.created_at LIMIT 1) AS owner_phone,
         (SELECT COALESCE(SUM(b.total),0) FROM bookings b JOIN venues v ON v.id = b.venue_id
            WHERE v.organization_id = o.id AND b.source = 'online' AND b.status IN ('confirmed','completed')
            AND substr(b.date,1,7) = ?) AS gmv_month
       FROM organizations o ORDER BY gmv_month DESC, o.id`,
    currentMonth(),
  );
  // gói thực tế (hết hạn → free)
  res.json(rows.map((o) => ({ ...o, plan: effectivePlan(o) })));
});

adminOrgsRouter.post('/orgs/:id/status', async (req, res) => {
  const org = await organizationsRepository.findById(parse(idSchema, req.params.id));
  if (!org) return notFound('Không tìm thấy tổ chức');
  const { status, reason } = parse(orgStatusSchema, req.body);
  await organizationsRepository.setStatus(org.id, status);
  const [title, body] =
    status === 'active'
      ? ['✅ Tổ chức đã được mở lại', `${org.name} hoạt động bình thường trở lại.`]
      : ['⛔ Tổ chức bị tạm khoá', `${org.name} bị tạm khoá. ${reason ?? ''}`];
  for (const userId of await organizationsRepository.memberIds(org.id, ['owner', 'manager'])) {
    await notificationsService.notify(userId, title, body, '/owner');
  }
  res.json({ ok: true });
});
