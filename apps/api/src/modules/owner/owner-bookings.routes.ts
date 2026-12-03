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
ownerBookingsRouter.get('/schedule', requirePerm('schedule', 'bookings.view'), (req, res) => {
  const query = parse(scheduleQuery, req.query);
  const venue = ownVenue(currentOrg(req), query.venue_id);
  const date = query.date ?? todayVN();
  const schedule: Schedule = {
    venue: toVenue(venue),
    date,
    courts: courtsRepository.listByVenue(venue.id),
    bookings: bookingsRepository.findView(
      `b.venue_id = ? AND b.date = ? AND b.status != 'cancelled' ORDER BY b.start_hour`,
      venue.id,
      date,
    ),
    now: nowVN(),
  };
  res.json(schedule);
});

ownerBookingsRouter.get('/bookings', requirePerm('bookings.view', 'schedule'), (req, res) => {
  const query = parse(listQuery, req.query);
  const ids = orgVenueIds(currentOrg(req), query.venue_id);
  const where = createWhere();
  where.add(`b.venue_id IN (${sqlIdList(ids)})`);
  const add = where.add;
  if (query.status) add('b.status = ?', query.status);
  if (query.source) add('b.source = ?', query.source);
  if (query.from) add('b.date >= ?', query.from);
  if (query.to) add('b.date <= ?', query.to);
  if (query.q) {
    const like = `%${query.q}%`;
    add('(b.code LIKE ? OR b.customer_name LIKE ? OR b.customer_phone LIKE ?)', like, like, like);
  }
  const order = query.status === 'pending' ? 'ASC' : 'DESC';
  res.json(
    bookingsRepository.findView(
      `${where.conditions()} ORDER BY b.date ${order}, b.start_hour ${order} LIMIT 300`,
      ...where.params,
    ),
  );
});

ownerBookingsRouter.post('/bookings', requirePerm('bookings.walkin'), (req, res) => {
  const count = ownerBookingsService.createWalkin(currentOrg(req), parse(walkinSchema, req.body));
  res.json({ ok: true, count });
});

ownerBookingsRouter.post('/bookings/:id/status', requirePerm('bookings.manage'), (req, res) => {
  const { status, reason } = parse(statusChangeSchema, req.body);
  ownerBookingsService.changeStatus(currentOrg(req), parse(idSchema, req.params.id), status, reason);
  res.json({ ok: true });
});

ownerBookingsRouter.post('/bookings/:id/paid', requirePerm('bookings.payment'), (req, res) => {
  ownerBookingsService.markPaid(currentOrg(req), parse(idSchema, req.params.id));
  res.json({ ok: true });
});
