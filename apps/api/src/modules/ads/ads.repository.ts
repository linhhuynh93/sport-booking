import type { Ad, AdInput, AdPlacement } from '@sango/shared';
import { execute, queryAll, queryOne } from '../../db/connection.js';

type AdRow = Omit<Ad, 'active'> & { active: number };
const toAd = (r: AdRow): Ad => ({ ...r, active: r.active === 1 });

export const adsRepository = {
  list: (): Ad[] => queryAll<AdRow>('SELECT * FROM ads ORDER BY ends_on DESC, id DESC').map(toAd),

  findById: (id: number): Ad | undefined => {
    const row = queryOne<AdRow>('SELECT * FROM ads WHERE id = ?', id);
    return row && toAd(row);
  },

  /** Banner đang chạy ở 1 vị trí; ưu tiên banner nhắm đúng môn */
  running: (placement: AdPlacement, today: string, sport: string | undefined): Ad[] =>
    queryAll<AdRow>(
      `SELECT * FROM ads WHERE active = 1 AND placement = ? AND starts_on <= ? AND ends_on >= ?
       AND (sport IS NULL OR sport = ?) ORDER BY sport IS NULL`,
      placement,
      today,
      today,
      sport ?? '',
    ).map(toAd),

  /** Banner có ngày chạy giao với khoảng [from, to] */
  overlapping: (from: string, to: string): Ad[] =>
    queryAll<AdRow>('SELECT * FROM ads WHERE starts_on <= ? AND ends_on >= ?', to, from).map(toAd),

  create(a: AdInput): number {
    return execute(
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
    ).lastId;
  },

  update(id: number, a: AdInput): void {
    execute(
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

  track(id: number, field: 'impressions' | 'clicks'): void {
    execute(`UPDATE ads SET ${field} = ${field} + 1 WHERE id = ?`, id);
  },
};
