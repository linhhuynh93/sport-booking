/** Admin: thống kê, đối soát, voucher toàn sàn, kiểm duyệt đánh giá, cấu hình */
import { Router } from 'express';
import { currentMonth } from '../../lib/time.js';
import { idSchema, monthSchema, optional, parse, z } from '../../lib/validation.js';
import { reviewsRepository } from '../reviews/reviews.repository.js';
import { settingsRepository } from '../settings/settings.repository.js';
import { vouchersRepository } from '../vouchers/vouchers.repository.js';
import { vouchersService } from '../vouchers/vouchers.service.js';
import { adminStatsService } from './admin-stats.service.js';

const settingsSchema = z.object({
  commission_rate: optional(z.coerce.number().int().min(0).max(50)),
  cancel_min_hours: optional(z.coerce.number().int().min(0).max(72)),
  full_refund_hours: optional(z.coerce.number().int().min(0).max(168)),
  max_days_ahead: optional(z.coerce.number().int().min(1).max(180)),
  platform_name: optional(z.string().trim().min(1).max(40)),
  service_fee: optional(z.coerce.number().int().min(0).max(50_000)),
  platform_bank: optional(z.string().trim().max(200)),
  addon_commission_rate: optional(z.coerce.number().int().min(0).max(50)),
  plus_price: optional(z.coerce.number().int().min(0).max(1_000_000)),
  plus_days_ahead: optional(z.coerce.number().int().min(1).max(365)),
  tournament_commission_rate: optional(z.coerce.number().int().min(0).max(50)),
  coach_commission_rate: optional(z.coerce.number().int().min(0).max(50)),
  corporate_fee_rate: optional(z.coerce.number().int().min(0).max(30)),
});

export const adminPlatformRouter = Router();

adminPlatformRouter.get('/stats', (_req, res) => {
  res.json(adminStatsService.dashboard());
});

adminPlatformRouter.get('/payouts', (req, res) => {
  const month = parse(optional(monthSchema), req.query.month) ?? currentMonth();
  res.json(adminStatsService.payouts(month));
});

// ----- voucher toàn sàn -----
adminPlatformRouter.get('/vouchers', (_req, res) => {
  res.json(vouchersRepository.listAll());
});

adminPlatformRouter.post('/vouchers', (req, res) => {
  vouchersService.create(null, req.body);
  res.json({ ok: true });
});

adminPlatformRouter.put('/vouchers/:id', (req, res) => {
  const { active } = parse(z.object({ active: z.boolean() }), req.body);
  vouchersRepository.setActive(parse(idSchema, req.params.id), active);
  res.json({ ok: true });
});

// ----- đánh giá -----
adminPlatformRouter.get('/reviews', (_req, res) => {
  res.json(reviewsRepository.listAll());
});

adminPlatformRouter.post('/reviews/:id/hide', (req, res) => {
  const { hidden } = parse(z.object({ hidden: z.boolean() }), req.body);
  reviewsRepository.setHidden(parse(idSchema, req.params.id), hidden);
  res.json({ ok: true });
});

// ----- cấu hình -----
adminPlatformRouter.get('/settings', (_req, res) => {
  res.json(settingsRepository.get());
});

adminPlatformRouter.put('/settings', (req, res) => {
  const input = parse(settingsSchema, req.body);
  const values = Object.fromEntries(Object.entries(input).filter(([, v]) => (v as unknown) !== undefined));
  settingsRepository.update(values);
  res.json(settingsRepository.get());
});
