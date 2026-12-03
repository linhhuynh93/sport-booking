import type { Schedule } from '@sango/shared';
import { Router } from 'express';
import { sqlIdList } from '../../db/connection.js';
import { createWhere } from '../../db/where.js';
import { nowVN, todayVN } from '../../lib/time.js';
import { dateSchema, idSchema, optional, parse, z } from '../../lib/validation.js';
import { currentOrg, requirePerm } from './org-context.js';
import { bookingsRepository } from '../bookings/bookings.repository.js';
import { courtsRepository, toVenue } from '../venues/venues.repository.js';
import { ownerBookingsService, statusChangeSchema, walkinSchema } from './owner-bookings.service.js';
import { orgVenueIds, ownVenue } from './ownership.js';

const scheduleQuery = z.object({ venue_id: idSchema, date: optional(dateSchema) });

const listQuery = z.object({
  venue_id: optional(idSchema),
  status: optional(z.enum(['pending', 'confirmed', 'completed', 'cancelled', 'no_show'])),
  source: optional(z.enum(['online', 'walkin', 'block'])),
  from: optional(dateSchema),
  to: optional(dateSchema),
  q: optional(z.string().trim().max(50)),
});

export const ownerBookingsRouter = Router();

/** Lịch dạng lưới (sân × giờ) của 1 cụm sân trong 1 ngày */
ownerBookingsRouter.get('/schedule', requirePerm('schedule', 'bookings.view'), async (req, res) => {
  const query = parse(scheduleQuery, req.query);
  const venue = await ownVenue(currentOrg(req), query.venue_id);
  const date = query.date ?? todayVN();
  const schedule: Schedule = {
    venue: toVenue(venue),
    date,
    courts: await courtsRepository.listByVenue(venue.id),
    bookings: await bookingsRepository.findView(
      `b.venue_id = ? AND b.date = ? AND b.status != 'cancelled' ORDER BY b.start_hour`,
      venue.id,
      date,
    ),
    now: nowVN(),
  };
  res.json(schedule);
});

ownerBookingsRouter.get('/bookings', requirePerm('bookings.view', 'schedule'), async (req, res) => {
  const query = parse(listQuery, req.query);
  const ids = await orgVenueIds(currentOrg(req), query.venue_id);
  const where = createWhere();
  where.add(`b.venue_id IN (${sqlIdList(ids)})`);
  const add = where.add;
  if (query.status) add('b.status = ?', query.status);
  if (query.source) add('b.source = ?', query.source);
  if (query.from) add('b.date >= ?', query.from);
  if (query.to) add('b.date <= ?', query.to);
  if (query.q) {
    const like = `%${query.q}%`;
    add('(b.code ILIKE ? OR b.customer_name ILIKE ? OR b.customer_phone ILIKE ?)', like, like, like);
  }
  const order = query.status === 'pending' ? 'ASC' : 'DESC';
  res.json(
    await bookingsRepository.findView(
      `${where.conditions()} ORDER BY b.date ${order}, b.start_hour ${order} LIMIT 300`,
      ...where.params,
    ),
  );
});

ownerBookingsRouter.post('/bookings', requirePerm('bookings.walkin'), async (req, res) => {
  const count = await ownerBookingsService.createWalkin(currentOrg(req), parse(walkinSchema, req.body));
  res.json({ ok: true, count });
});

ownerBookingsRouter.post('/bookings/:id/status', requirePerm('bookings.manage'), async (req, res) => {
  const { status, reason } = parse(statusChangeSchema, req.body);
  await ownerBookingsService.changeStatus(currentOrg(req), parse(idSchema, req.params.id), status, reason);
  res.json({ ok: true });
});

ownerBookingsRouter.post('/bookings/:id/paid', requirePerm('bookings.payment'), async (req, res) => {
  await ownerBookingsService.markPaid(currentOrg(req), parse(idSchema, req.params.id));
  res.json({ ok: true });
});
