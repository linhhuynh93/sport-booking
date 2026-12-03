/** Admin: duyệt cụm sân, quản lý người dùng, xem đơn */
import type { AdminUser, AdminVenue } from '@sango/shared';
import { Router } from 'express';
import { queryAll, queryOne } from '../../db/connection.js';
import { createWhere } from '../../db/where.js';
import { badRequest, forbidden, notFound } from '../../lib/errors.js';
import { isSuperAdmin } from './admin-access.js';
import { idSchema, optional, parse, textSchema, z } from '../../lib/validation.js';
import { currentUser } from '../../middleware/auth.js';
import { bookingsRepository } from '../bookings/bookings.repository.js';
import { NOTIFY, organizationsService } from '../organizations/organizations.service.js';
import { usersRepository } from '../users/users.repository.js';
import { toVenue, venuesRepository, type VenueRow } from '../venues/venues.repository.js';

type Message = [title: string, body: string];

const VENUE_STATUS_MESSAGES: Record<
  'active' | 'suspended' | 'rejected',
  (name: string, reason: string) => Message
> = {
  active: (name) => ['✅ Cụm sân đã được duyệt', `${name} đã hiển thị cho người chơi.`],
  suspended: (name, reason) => ['⛔ Cụm sân bị tạm ngưng', `${name} bị tạm ngưng. ${reason}`],
  rejected: (name, reason) => [
    'Cụm sân không được duyệt',
    `${name}: ${reason || 'Vui lòng bổ sung thông tin.'}`,
  ],
};

export const adminManagementRouter = Router();

// ----- cụm sân -----
adminManagementRouter.get('/venues', (req, res) => {
  const { status } = parse(
    z.object({ status: optional(z.enum(['pending', 'active', 'suspended', 'rejected'])) }),
    req.query,
  );
  const rows = queryAll<
    VenueRow &
      Pick<
        AdminVenue,
        'owner_name' | 'owner_phone' | 'court_count' | 'booking_count' | 'org_name' | 'org_slug'
      >
  >(
    `SELECT v.*, u.name AS owner_name, u.phone AS owner_phone, o.name AS org_name, o.slug AS org_slug,
       (SELECT COUNT(*) FROM courts c WHERE c.venue_id = v.id) AS court_count,
       (SELECT COUNT(*) FROM bookings b WHERE b.venue_id = v.id) AS booking_count
     FROM venues v JOIN users u ON u.id = v.owner_id LEFT JOIN organizations o ON o.id = v.organization_id
     ${status ? 'WHERE v.status = ?' : ''}
     ORDER BY CASE v.status WHEN 'pending' THEN 0 ELSE 1 END, v.id DESC`,
    ...(status ? [status] : []),
  );
  const list: AdminVenue[] = rows.map((row) => ({
    ...toVenue(row),
    owner_name: row.owner_name,
    owner_phone: row.owner_phone,
    org_name: row.org_name,
    org_slug: row.org_slug,
    court_count: row.court_count,
    booking_count: row.booking_count,
    rating: venuesRepository.rating(row.id).avg,
    courts: queryAll('SELECT name, sport, price FROM courts WHERE venue_id = ?', row.id),
  }));
  res.json(list);
});

adminManagementRouter.post('/venues/:id/status', (req, res) => {
  const venue = venuesRepository.findById(parse(idSchema, req.params.id));
  if (!venue) return notFound();
  const { status, reason } = parse(
    z.object({ status: z.enum(['active', 'suspended', 'rejected']), reason: textSchema(200) }),
    req.body,
  );
  venuesRepository.setStatus(venue.id, status);
  const [title, body] = VENUE_STATUS_MESSAGES[status](venue.name, reason);
  organizationsService.notifyVenueTeam(venue.id, NOTIFY.venueStatus, { title, body, link: '/owner/venues' });
  res.json({ ok: true });
});

// ----- người dùng -----
adminManagementRouter.get('/users', (req, res) => {
  const query = parse(
    z.object({
      role: optional(z.enum(['player', 'owner', 'admin'])),
      q: optional(z.string().trim().max(50)),
    }),
    req.query,
  );
  const where = createWhere();
  if (query.role) where.add('u.role = ?', query.role);
  if (query.q) where.add('(u.name LIKE ? OR u.phone LIKE ?)', `%${query.q}%`, `%${query.q}%`);
  res.json(
    queryAll<AdminUser>(
      `SELECT u.id, u.name, u.phone, u.email, u.role, u.status, u.reputation, u.created_at,
         (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS bookings,
         (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id AND b.status = 'no_show') AS no_show,
         (SELECT COUNT(*) FROM venues v JOIN organization_members m ON m.organization_id = v.organization_id
          WHERE m.user_id = u.id) AS venues
       FROM users u WHERE ${where.conditions()} ORDER BY u.id DESC LIMIT 500`,
      ...where.params,
    ),
  );
});

adminManagementRouter.post('/users/:id/status', (req, res) => {
  const target = usersRepository.findById(parse(idSchema, req.params.id));
  if (!target) return notFound();
  if (target.id === currentUser(req).id) badRequest('Không thể tự khoá chính mình');
  if (target.role === 'admin' && !isSuperAdmin(currentUser(req))) {
    forbidden('Chỉ quản trị viên chính mới khoá được tài khoản quản trị');
  }
  const input = parse(
    z.object({
      status: z.enum(['active', 'locked']),
      reputation: optional(z.coerce.number().int().min(0).max(100)),
    }),
    req.body,
  );
  usersRepository.setStatus(target.id, input.status);
  if (input.status === 'locked') usersRepository.deleteSessionsOf(target.id);
  if (input.reputation !== undefined) usersRepository.setReputation(target.id, input.reputation);
  res.json({ ok: true });
});

// ----- đơn đặt -----
adminManagementRouter.get('/bookings', (req, res) => {
  const query = parse(
    z.object({
      status: optional(z.enum(['pending', 'confirmed', 'completed', 'cancelled', 'no_show'])),
      source: optional(z.enum(['online', 'walkin', 'block'])),
      q: optional(z.string().trim().max(50)),
    }),
    req.query,
  );
  const where = createWhere();
  if (query.status) where.add('b.status = ?', query.status);
  if (query.source) where.add('b.source = ?', query.source);
  if (query.q) {
    const like = `%${query.q}%`;
    where.add(
      '(b.code LIKE ? OR b.customer_name LIKE ? OR b.customer_phone LIKE ? OR v.name LIKE ?)',
      like,
      like,
      like,
      like,
    );
  }
  res.json(
    bookingsRepository.findView(`${where.conditions()} ORDER BY b.id DESC LIMIT 300`, ...where.params),
  );
});

/** Số lượng việc cần xử lý (badge trên menu) */
adminManagementRouter.get('/badges', (_req, res) => {
  res.json({
    pendingVenues:
      queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM venues WHERE status = 'pending'`)?.n ?? 0,
    pendingInvoices:
      queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM invoices WHERE status = 'pending'`)?.n ?? 0,
  });
});
