/** Dịch vụ bán thêm khi đặt sân (thuê vợt/bóng, nước, trọng tài…) */
import type { AddonPick, VenueAddon } from '@sango/shared';
import { Router } from 'express';
import { execute, queryAll, queryOne } from '../../db/connection.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { idSchema, parse, z } from '../../lib/validation.js';
import { isEnabled, requireFeature } from '../features/features.js';
import { currentOrg, requirePerm } from '../owner/org-context.js';
import { ownVenue } from '../owner/ownership.js';

type AddonRow = Omit<VenueAddon, 'active'> & { active: number };
const toAddon = (r: AddonRow): VenueAddon => ({ ...r, active: r.active === 1 });

export const addonSchema = z.object({
  name: z.string().trim().min(2, 'Tên dịch vụ quá ngắn').max(60),
  price: z.coerce.number().int().min(1000, 'Giá tối thiểu 1.000đ').max(5_000_000),
  active: z.boolean().default(true),
});

export const addonPicksSchema = z
  .array(z.object({ addon_id: idSchema, qty: z.coerce.number().int().min(0).max(20) }))
  .max(20)
  .default([]);

export const addonsRepository = {
  listByVenue: async (venueId: number, onlyActive = false): Promise<VenueAddon[]> =>
    (
      await queryAll<AddonRow>(
        `SELECT * FROM venue_addons WHERE venue_id = ? ${onlyActive ? 'AND active = 1' : ''} ORDER BY price`,
        venueId,
      )
    ).map(toAddon),

  findById: async (id: number): Promise<VenueAddon | undefined> => {
    const row = await queryOne<AddonRow>('SELECT * FROM venue_addons WHERE id = ?', id);
    return row && toAddon(row);
  },

  create: async (venueId: number, a: z.infer<typeof addonSchema>): Promise<number> =>
    (
      await execute(
        'INSERT INTO venue_addons(venue_id, name, price, active) VALUES (?,?,?,?)',
        venueId,
        a.name,
        a.price,
        a.active ? 1 : 0,
      )
    ).lastId,

  async update(id: number, a: z.infer<typeof addonSchema>): Promise<void> {
    await execute(
      'UPDATE venue_addons SET name = ?, price = ?, active = ? WHERE id = ?',
      a.name,
      a.price,
      a.active ? 1 : 0,
      id,
    );
  },
};

/** Tính tiền dịch vụ bán thêm cho 1 buổi; chức năng tắt → 0 */
export async function priceAddons(
  venueId: number,
  picks: AddonPick[],
): Promise<{ total: number; summary: string }> {
  const chosen = picks.filter((p) => p.qty > 0);
  if (!chosen.length || !isEnabled('upsell')) return { total: 0, summary: '' };
  const available = new Map((await addonsRepository.listByVenue(venueId, true)).map((a) => [a.id, a]));
  let total = 0;
  const parts: string[] = [];
  for (const pick of chosen) {
    const addon = available.get(pick.addon_id);
    if (!addon) badRequest('Dịch vụ bán thêm không còn phục vụ, vui lòng tải lại trang');
    total += addon.price * pick.qty;
    parts.push(`${String(pick.qty)}× ${addon.name}`);
  }
  return { total, summary: parts.join(', ') };
}

/** /api/owner/… – chủ sân quản lý dịch vụ bán thêm */
export const ownerAddonsRouter = Router();
ownerAddonsRouter.use(['/venues/:id/addons', '/addons'], requireFeature('upsell'));

ownerAddonsRouter.get('/venues/:id/addons', requirePerm('addons'), async (req, res) => {
  const venue = await ownVenue(currentOrg(req), parse(idSchema, req.params.id));
  res.json(await addonsRepository.listByVenue(venue.id));
});

ownerAddonsRouter.post('/venues/:id/addons', requirePerm('addons'), async (req, res) => {
  const venue = await ownVenue(currentOrg(req), parse(idSchema, req.params.id));
  res.json({ id: await addonsRepository.create(venue.id, parse(addonSchema, req.body)) });
});

ownerAddonsRouter.put('/addons/:id', requirePerm('addons'), async (req, res) => {
  const addon = await addonsRepository.findById(parse(idSchema, req.params.id));
  if (!addon) return notFound('Không tìm thấy dịch vụ');
  await ownVenue(currentOrg(req), addon.venue_id);
  await addonsRepository.update(addon.id, parse(addonSchema, req.body));
  res.json({ ok: true });
});
