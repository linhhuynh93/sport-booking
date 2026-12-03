/** Affiliate dụng cụ thể thao: gợi ý sản phẩm theo môn, link sang sàn TMĐT, đếm lượt bấm */
import type { AffiliateInput, AffiliateProduct, PublicAffiliate } from '@sango/shared';
import { Router } from 'express';
import { execute, queryAll, queryOne } from '../../db/connection.js';
import { notFound } from '../../lib/errors.js';
import { idSchema, parse, z } from '../../lib/validation.js';
import { SPORTS } from '../catalog/catalog.js';
import { requireFeature } from '../features/features.js';
import { resolveSite } from '../organizations/site.js';

type Row = Omit<AffiliateProduct, 'active'> & { active: number };
const toProduct = (r: Row): AffiliateProduct => ({ ...r, active: r.active === 1 });

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  merchant: z.string().trim().min(2).max(40),
  price: z.coerce.number().int().min(0).max(100_000_000),
  url: z
    .string()
    .trim()
    .pipe(z.url('Đường dẫn không hợp lệ'))
    .refine((u) => /^https?:\/\//.test(u), 'Đường dẫn phải bắt đầu bằng http(s)://'),
  sport: z
    .string()
    .nullable()
    .default(null)
    .transform((s) => (s?.length ? s : null))
    .refine((s) => s === null || s in SPORTS, 'Môn không hợp lệ'),
  commission_rate: z.coerce.number().int().min(0).max(50).default(5),
  active: z.boolean().default(true),
});

const values = (p: AffiliateInput): (string | number | null)[] => [
  p.name,
  p.merchant,
  p.price,
  p.url,
  p.sport,
  p.commission_rate,
  p.active ? 1 : 0,
];

export const affiliateRouter = Router();
affiliateRouter.use(requireFeature('affiliate'));

/** Tối đa 3 sản phẩm gợi ý, ưu tiên đúng môn */
affiliateRouter.get('/', async (req, res) => {
  if (await resolveSite(req)) {
    res.json([]);
    return;
  }
  const { sport } = parse(z.object({ sport: z.string().max(30).optional() }), req.query);
  const list = await queryAll<PublicAffiliate>(
    `SELECT id, name, merchant, price, sport FROM affiliate_products
     WHERE active = 1 AND (sport IS NULL OR sport = ?) ORDER BY sport IS NULL, RANDOM() LIMIT 3`,
    sport ?? '',
  );
  res.json(list);
});

affiliateRouter.get('/:id/go', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const row = await queryOne<{ url: string }>(
    'SELECT url FROM affiliate_products WHERE id = ? AND active = 1',
    id,
  );
  if (!row) return notFound();
  await execute('UPDATE affiliate_products SET clicks = clicks + 1 WHERE id = ?', id);
  res.redirect(302, row.url);
});

export const adminAffiliateRouter = Router();
adminAffiliateRouter.use('/affiliate', requireFeature('affiliate'));

adminAffiliateRouter.get('/affiliate', async (_req, res) => {
  res.json(
    (await queryAll<Row>('SELECT * FROM affiliate_products ORDER BY clicks DESC, id DESC')).map(toProduct),
  );
});

adminAffiliateRouter.post('/affiliate', async (req, res) => {
  const p = parse(productSchema, req.body);
  const id = (
    await execute(
      `INSERT INTO affiliate_products(name, merchant, price, url, sport, commission_rate, active)
     VALUES (?,?,?,?,?,?,?)`,
      ...values(p),
    )
  ).lastId;
  res.json({ id });
});

adminAffiliateRouter.put('/affiliate/:id', async (req, res) => {
  const p = parse(productSchema, req.body);
  await execute(
    `UPDATE affiliate_products SET name=?, merchant=?, price=?, url=?, sport=?, commission_rate=?, active=?
     WHERE id = ?`,
    ...values(p),
    parse(idSchema, req.params.id),
  );
  res.json({ ok: true });
});
