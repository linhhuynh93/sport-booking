import { Router } from 'express';
import { idSchema, parse, z } from '../../lib/validation.js';
import { resolveSite } from '../organizations/site.js';
import { adsRepository } from './ads.repository.js';
import { adsService, PLACEMENTS } from './ads.service.js';

/** /api/ads – người chơi */
export const adsRouter = Router();

adsRouter.get('/', (req, res) => {
  // website riêng của tổ chức không hiện quảng cáo của sàn
  if (resolveSite(req)) {
    res.json(null);
    return;
  }
  const { placement, sport } = parse(
    z.object({ placement: z.enum(PLACEMENTS), sport: z.string().max(30).optional() }),
    req.query,
  );
  res.json(adsService.serve(placement, sport === '' ? undefined : sport));
});

adsRouter.get('/:id/go', (req, res) => {
  res.redirect(302, adsService.click(parse(idSchema, req.params.id)));
});

/** /api/admin/ads */
export const adminAdsRouter = Router();

adminAdsRouter.get('/ads', (_req, res) => {
  res.json(adsRepository.list());
});

adminAdsRouter.post('/ads', (req, res) => {
  res.json({ id: adsService.create(req.body) });
});

adminAdsRouter.put('/ads/:id', (req, res) => {
  adsService.update(parse(idSchema, req.params.id), req.body);
  res.json({ ok: true });
});
