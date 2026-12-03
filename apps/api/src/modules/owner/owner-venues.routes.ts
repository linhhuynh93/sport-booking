/** Chủ sân quản lý cụm sân & sân con */
import type { OwnerVenue } from '@sango/shared';
import { Router } from 'express';
import { idSchema, parse, phoneSchema, textSchema, z } from '../../lib/validation.js';
import { currentUser } from '../../middleware/auth.js';
import { currentOrg, requirePerm } from './org-context.js';
import { DISTRICTS, SPORTS } from '../catalog/catalog.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { usersRepository } from '../users/users.repository.js';
import { courtsRepository, toVenue, venuesRepository } from '../venues/venues.repository.js';
import { ownCourt, ownVenue } from './ownership.js';

const hour = z.coerce.number().int().min(0).max(24);
const nullableCoord = z.preprocess((v) => (v === '' || v == null ? null : v), z.coerce.number().nullable());

const venueSchema = z
  .object({
    name: z.string().trim().min(3, 'Tên cụm sân quá ngắn').max(120),
    address: z.string().trim().min(1, 'Vui lòng nhập địa chỉ').max(200),
    district: z.string().refine((d) => DISTRICTS.includes(d), 'Vui lòng chọn quận/huyện'),
    lat: nullableCoord,
    lng: nullableCoord,
    description: textSchema(2000),
    amenities: z.array(z.string().max(40)).max(30).default([]),
    open_hour: hour,
    close_hour: hour,
    peak_start: hour,
    peak_end: hour,
    phone: z.union([phoneSchema, z.literal('')]).default(''),
    bank_info: textSchema(200),
    auto_confirm: z.boolean().default(false),
  })
  .refine((v) => v.open_hour < v.close_hour, { error: 'Giờ mở/đóng cửa không hợp lệ', path: ['close_hour'] })
  .refine((v) => v.peak_start < v.peak_end, { error: 'Khung giờ cao điểm không hợp lệ', path: ['peak_end'] });

const courtSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên sân').max(60),
  sport: z.string().refine((s) => s in SPORTS, 'Môn thể thao không hợp lệ'),
  surface: textSchema(60),
  price: z.coerce.number().int().positive('Giá thuê phải lớn hơn 0'),
  peak_price: z.coerce.number().int().min(0).default(0),
  weekend_price: z.coerce.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

const toCourtRow = (c: z.infer<typeof courtSchema>): Parameters<typeof courtsRepository.create>[1] => ({
  ...c,
  active: c.active ? 1 : 0,
});

export const ownerVenuesRouter = Router();

ownerVenuesRouter.get('/venues', async (req, res) => {
  const ctx = currentOrg(req);
  const scope = ctx.venueScope;
  const rows = (await venuesRepository.listByOrg(ctx.org.id)).filter((v) => !scope || scope.includes(v.id));
  const list: OwnerVenue[] = await Promise.all(
    rows.map(async (row) => {
      const rating = await venuesRepository.rating(row.id);
      return {
        ...toVenue(row),
        courts: await courtsRepository.listByVenue(row.id),
        rating: rating.avg,
        review_count: rating.n,
      };
    }),
  );
  res.json(list);
});

ownerVenuesRouter.post('/venues', requirePerm('venues.manage'), async (req, res) => {
  const user = currentUser(req);
  const { org } = currentOrg(req);
  const input = parse(venueSchema, req.body);
  const id = await venuesRepository.create(org.id, user.id, input);
  for (const adminId of await usersRepository.adminIds()) {
    await notificationsService.notify(
      adminId,
      '🏟️ Cụm sân mới chờ duyệt',
      `${input.name} – ${org.name}`,
      '/admin/venues',
    );
  }
  res.json({ id });
});

ownerVenuesRouter.put('/venues/:id', requirePerm('venues.manage'), async (req, res) => {
  const venue = await ownVenue(currentOrg(req), parse(idSchema, req.params.id));
  await venuesRepository.update(venue.id, parse(venueSchema, req.body));
  res.json({ ok: true });
});

ownerVenuesRouter.post('/venues/:id/courts', requirePerm('venues.manage'), async (req, res) => {
  const venue = await ownVenue(currentOrg(req), parse(idSchema, req.params.id));
  const id = await courtsRepository.create(venue.id, toCourtRow(parse(courtSchema, req.body)));
  res.json({ id });
});

ownerVenuesRouter.put('/courts/:id', requirePerm('venues.manage'), async (req, res) => {
  const { court } = await ownCourt(currentOrg(req), parse(idSchema, req.params.id));
  await courtsRepository.update(court.id, toCourtRow(parse(courtSchema, req.body)));
  res.json({ ok: true });
});
