/** Chủ sân: thống kê, khách hàng, đối soát, đánh giá, voucher */
import { Router } from 'express';
import { notFound } from '../../lib/errors.js';
import { currentMonth } from '../../lib/time.js';
import { idSchema, monthSchema, optional, parse, textSchema, z } from '../../lib/validation.js';
import { currentOrg, requirePerm } from './org-context.js';
import { reviewsRepository } from '../reviews/reviews.repository.js';
import { vouchersRepository } from '../vouchers/vouchers.repository.js';
import { vouchersService } from '../vouchers/vouchers.service.js';
import { ownerStatsService } from './owner-stats.service.js';
import { orgVenueIds, ownVenue } from './ownership.js';

const venueQuery = z.object({ venue_id: optional(idSchema) });

export const ownerInsightsRouter = Router();

ownerInsightsRouter.get('/stats', requirePerm('stats'), (req, res) => {
  const { venue_id } = parse(venueQuery, req.query);
  res.json(ownerStatsService.dashboard(orgVenueIds(currentOrg(req), venue_id)));
});

ownerInsightsRouter.get('/customers', requirePerm('customers'), (req, res) => {
  const { venue_id } = parse(venueQuery, req.query);
  res.json(ownerStatsService.customers(orgVenueIds(currentOrg(req), venue_id)));
});

ownerInsightsRouter.get('/payouts', requirePerm('payouts'), (req, res) => {
  const month = parse(optional(monthSchema), req.query.month) ?? currentMonth();
  res.json(ownerStatsService.payout(currentOrg(req).org.id, month));
});

// ----- đánh giá -----
ownerInsightsRouter.get('/reviews', requirePerm('reviews'), (req, res) => {
  res.json(reviewsRepository.listByVenues(orgVenueIds(currentOrg(req))));
});

ownerInsightsRouter.post('/reviews/:id/reply', requirePerm('reviews'), (req, res) => {
  const review = reviewsRepository.findById(parse(idSchema, req.params.id));
  if (!review) return notFound();
  ownVenue(currentOrg(req), review.venue_id);
  const { reply } = parse(z.object({ reply: textSchema(1000) }), req.body);
  reviewsRepository.setReply(review.id, reply || null);
  res.json({ ok: true });
});

// ----- voucher riêng của sân -----
ownerInsightsRouter.get('/vouchers', requirePerm('vouchers'), (req, res) => {
  res.json(vouchersRepository.listByVenues(orgVenueIds(currentOrg(req))));
});

ownerInsightsRouter.post('/vouchers', requirePerm('vouchers'), (req, res) => {
  const { venue_id } = parse(z.object({ venue_id: idSchema }), req.body);
  const venue = ownVenue(currentOrg(req), venue_id);
  vouchersService.create(venue.id, req.body);
  res.json({ ok: true });
});

ownerInsightsRouter.put('/vouchers/:id', requirePerm('vouchers'), (req, res) => {
  const voucher = vouchersRepository.findById(parse(idSchema, req.params.id));
  if (voucher?.venue_id == null) return notFound();
  ownVenue(currentOrg(req), voucher.venue_id);
  vouchersRepository.setActive(voucher.id, parse(z.object({ active: z.boolean() }), req.body).active);
  res.json({ ok: true });
});
