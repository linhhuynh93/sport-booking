import { Router } from 'express';
import { idSchema, parse, z } from '../../lib/validation.js';
import { resolveSite } from '../organizations/site.js';
import { adsRepository } from './ads.repository.js';
import { adsService, PLACEMENTS } from './ads.service.js';

/** /api/ads – người chơi */
export const adsRouter = Router();

adsRouter.get('/', async (req, res) => {
  // website riêng của tổ chức không hiện quảng cáo của sàn
  if (await resolveSite(req)) {
    res.json(null);
    return;
  }
  const { placement, sport } = parse(
    z.object({ placement: z.enum(PLACEMENTS), sport: z.string().max(30).optional() }),
    req.query,
  );
  res.json(await adsService.serve(placement, sport === '' ? undefined : sport));
});

adsRouter.get('/:id/go', async (req, res) => {
  res.redirect(302, await adsService.click(parse(idSchema, req.params.id)));
});

/** /api/admin/ads */
export const adminAdsRouter = Router();

adminAdsRouter.get('/ads', async (_req, res) => {
  res.json(await adsRepository.list());
});

adminAdsRouter.post('/ads', async (req, res) => {
  res.json({ id: await adsService.create(req.body) });
});

adminAdsRouter.put('/ads/:id', async (req, res) => {
  await adsService.update(parse(idSchema, req.params.id), req.body);
  res.json({ ok: true });
});
