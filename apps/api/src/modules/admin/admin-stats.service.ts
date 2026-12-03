/** Thống kê toàn sàn & đối soát cho admin */
import type { AdminPayouts, AdminStats, Role, VenueStatus } from '@sango/shared';
import { queryAll, queryOne } from '../../db/connection.js';
import { addDays, todayVN } from '../../lib/time.js';
import { planOf } from '../billing/billing.service.js';

/** Đơn online thành công (tính GMV & hoa hồng) */
const ONLINE_REVENUE = `b.status IN ('confirmed','completed') AND b.source = 'online'`;

interface Totals {
  gmv: number;
  commission: number;
  n: number;
}

async function totals(where: string, ...params: string[]): Promise<Totals> {
  return (
    (await queryOne<Totals>(
      `SELECT COALESCE(SUM(b.total),0) AS gmv, COALESCE(SUM(b.commission),0) AS commission, COUNT(*) AS n
       FROM bookings b WHERE ${ONLINE_REVENUE} AND ${where}`,
      ...params,
    )) ?? { gmv: 0, commission: 0, n: 0 }
  );
}

async function countBy<K extends string>(sql: string): Promise<Partial<Record<K, number>>> {
  return Object.fromEntries((await queryAll<{ k: K; n: number }>(sql)).map((r) => [r.k, r.n])) as Partial<
    Record<K, number>
  >;
}

export const adminStatsService = {
  async dashboard(): Promise<AdminStats> {
    const today = todayVN();
    const month = today.slice(0, 7);
    const days = await Promise.all(
      Array.from({ length: 30 }, async (_, i) => {
        const date = addDays(today, i - 29);
        const t = await totals('b.date = ?', date);
        return { date, gmv: t.gmv, commission: t.commission, bookings: t.n };
      }),
    );

    return {
      today: await totals('b.date = ?', today),
      month: await totals('substr(b.date,1,7) = ?', month),
      days,
      users: await countBy<Role>('SELECT role AS k, COUNT(*) AS n FROM users GROUP BY role'),
      venues: await countBy<VenueStatus>('SELECT status AS k, COUNT(*) AS n FROM venues GROUP BY status'),
      top_venues: await queryAll(
        `SELECT v.id, v.name, v.district, COALESCE(SUM(b.total),0) AS gmv, COUNT(b.id) AS bookings,
           COALESCE(SUM(b.commission),0) AS commission
         FROM venues v LEFT JOIN bookings b ON b.venue_id = v.id AND ${ONLINE_REVENUE} AND substr(b.date,1,7) = ?
         GROUP BY v.id ORDER BY gmv DESC LIMIT 10`,
        month,
      ),
      by_sport: await queryAll(
        `SELECT c.sport, COUNT(*) AS n, COALESCE(SUM(b.total),0) AS gmv
         FROM bookings b JOIN courts c ON c.id = b.court_id
         WHERE ${ONLINE_REVENUE} AND substr(b.date,1,7) = ? GROUP BY c.sport ORDER BY gmv DESC`,
        month,
      ),
      new_users:
        (
          await queryOne<{ n: number }>(
            `SELECT COUNT(*) AS n FROM users WHERE created_at >= datetime('now', '-30 days')`,
          )
        )?.n ?? 0,
      cancel_rate:
        (
          await queryOne<{ r: number | null }>(
            `SELECT ROUND(100.0 * SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) / GREATEST(COUNT(*), 1), 1) AS r
           FROM bookings WHERE source = 'online' AND substr(date,1,7) = ?`,
            month,
          )
        )?.r ?? null,
    };
  },

  async payouts(month: string): Promise<AdminPayouts> {
    const rows = await queryAll<Omit<AdminPayouts['rows'][number], 'payout'>>(
      `SELECT o.id, o.name, o.phone, o.bank_info, COUNT(b.id) AS bookings,
         COALESCE(SUM(CASE WHEN b.payment_method IN ('online','corporate') THEN b.total END),0) AS collected,
         COALESCE(SUM(b.total),0) AS gmv, COALESCE(SUM(b.commission),0) AS commission,
         COALESCE(SUM(CASE WHEN b.payment_method NOT IN ('online','corporate') THEN b.service_fee END),0) AS service_fee
       FROM organizations o JOIN venues v ON v.organization_id = o.id JOIN bookings b ON b.venue_id = v.id
       WHERE ${ONLINE_REVENUE} AND substr(b.date,1,7) = ?
       GROUP BY o.id ORDER BY gmv DESC`,
      month,
    );
    return {
      month,
      rows: await Promise.all(
        rows.map(async (r) => ({
          ...r,
          plan: await planOf(r.id),
          payout: r.collected - r.commission - r.service_fee,
        })),
      ),
    };
  },
};
