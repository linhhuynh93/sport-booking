import type { Ad, AdInput, AdPlacement } from '@sango/shared';
import { execute, queryAll, queryOne } from '../../db/connection.js';

type AdRow = Omit<Ad, 'active'> & { active: number };
const toAd = (r: AdRow): Ad => ({ ...r, active: r.active === 1 });

export const adsRepository = {
  list: async (): Promise<Ad[]> =>
    (await queryAll<AdRow>('SELECT * FROM ads ORDER BY ends_on DESC, id DESC')).map(toAd),

  findById: async (id: number): Promise<Ad | undefined> => {
    const row = await queryOne<AdRow>('SELECT * FROM ads WHERE id = ?', id);
    return row && toAd(row);
  },

  /** Banner đang chạy ở 1 vị trí; ưu tiên banner nhắm đúng môn */
  running: async (placement: AdPlacement, today: string, sport: string | undefined): Promise<Ad[]> =>
    (
      await queryAll<AdRow>(
        `SELECT * FROM ads WHERE active = 1 AND placement = ? AND starts_on <= ? AND ends_on >= ?
       AND (sport IS NULL OR sport = ?) ORDER BY sport IS NULL`,
        placement,
        today,
        today,
        sport ?? '',
      )
    ).map(toAd),

  /** Banner có ngày chạy giao với khoảng [from, to] */
  overlapping: async (from: string, to: string): Promise<Ad[]> =>
    (await queryAll<AdRow>('SELECT * FROM ads WHERE starts_on <= ? AND ends_on >= ?', to, from)).map(toAd),

  async create(a: AdInput): Promise<number> {
    return (
      await execute(
        `INSERT INTO ads(advertiser, title, body, cta, url, placement, sport, starts_on, ends_on, price, active)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        a.advertiser,
        a.title,
        a.body,
        a.cta,
        a.url,
        a.placement,
        a.sport,
        a.starts_on,
        a.ends_on,
        a.price,
        a.active ? 1 : 0,
      )
    ).lastId;
  },

  async update(id: number, a: AdInput): Promise<void> {
    await execute(
      `UPDATE ads SET advertiser=?, title=?, body=?, cta=?, url=?, placement=?, sport=?, starts_on=?, ends_on=?,
       price=?, active=? WHERE id = ?`,
      a.advertiser,
      a.title,
      a.body,
      a.cta,
      a.url,
      a.placement,
      a.sport,
      a.starts_on,
      a.ends_on,
      a.price,
      a.active ? 1 : 0,
      id,
    );
  },

  async track(id: number, field: 'impressions' | 'clicks'): Promise<void> {
    await execute(`UPDATE ads SET ${field} = ${field} + 1 WHERE id = ?`, id);
  },
};
