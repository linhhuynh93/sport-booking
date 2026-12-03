/** Thống kê cho dashboard chủ sân */
import type { BookingSource, Customer, OwnerStats, Payout } from '@sango/shared';
import { queryAll, queryOne, sqlIdList } from '../../db/connection.js';
import { addDays, nowVN, todayVN } from '../../lib/time.js';
import { bookingsRepository } from '../bookings/bookings.repository.js';
import { commissionRateFor } from '../billing/billing.service.js';

/** Đơn tính doanh thu: đã xác nhận/hoàn thành, không tính khoá lịch */
const REVENUE = `status IN ('confirmed','completed') AND source != 'block'`;

async function totals(
  ids: string,
  where: string,
  ...params: string[]
): Promise<{ revenue: number; n: number; commission: number }> {
  return (
    (await queryOne(
      `SELECT COALESCE(SUM(total),0) AS revenue, COUNT(*) AS n, COALESCE(SUM(commission),0) AS commission
       FROM bookings WHERE venue_id IN (${ids}) AND ${REVENUE} AND ${where}`,
      ...params,
    )) ?? { revenue: 0, n: 0, commission: 0 }
  );
}

async function countStatus(ids: string, status: string, month: string): Promise<number> {
  return (
    (
      await queryOne<{ n: number }>(
        `SELECT COUNT(*) AS n FROM bookings WHERE venue_id IN (${ids}) AND status = ? AND substr(date,1,7) = ?`,
        status,
        month,
      )
    )?.n ?? 0
  );
}

/** Tỉ lệ lấp đầy (%) trong khoảng ngày */
async function occupancy(ids: string, from: string, to: string, days: number): Promise<number> {
  const capacity =
    (
      await queryOne<{ h: number }>(
        `SELECT COALESCE(SUM(v.close_hour - v.open_hour),0) AS h FROM courts c JOIN venues v ON v.id = c.venue_id
       WHERE c.venue_id IN (${ids}) AND c.active = 1`,
      )
    )?.h ?? 0;
  if (!capacity) return 0;
  const booked =
    (
      await queryOne<{ h: number }>(
        `SELECT COALESCE(SUM(end_hour - start_hour),0) AS h FROM bookings WHERE venue_id IN (${ids})
       AND status IN ('pending','confirmed','completed') AND date BETWEEN ? AND ?`,
        from,
        to,
      )
    )?.h ?? 0;
  return Math.round((booked * 100) / (capacity * days));
}

async function revenueByDay(ids: string, today: string): Promise<OwnerStats['days']> {
  return await Promise.all(
    Array.from({ length: 14 }, async (_, i) => {
      const date = addDays(today, i - 13);
      const row = await queryOne<{ online: number; walkin: number }>(
        `SELECT COALESCE(SUM(CASE WHEN source='online' THEN total END),0) AS online,
              COALESCE(SUM(CASE WHEN source='walkin' THEN total END),0) AS walkin
       FROM bookings WHERE venue_id IN (${ids}) AND ${REVENUE} AND date = ?`,
        date,
      );
      return { date, online: row?.online ?? 0, walkin: row?.walkin ?? 0 };
    }),
  );
}

/** Số giờ được đặt theo từng khung giờ trong 30 ngày (tìm giờ cao điểm thực tế) */
async function busyHours(ids: string, today: string): Promise<number[]> {
  const hours = Array.from({ length: 24 }, () => 0);
  const rows = await queryAll<{ start_hour: number; end_hour: number }>(
    `SELECT start_hour, end_hour FROM bookings WHERE venue_id IN (${ids})
     AND status IN ('confirmed','completed') AND date BETWEEN ? AND ?`,
    addDays(today, -29),
    today,
  );
  for (const b of rows) for (let h = b.start_hour; h < b.end_hour; h++) hours[h] = (hours[h] ?? 0) + 1;
  return hours;
}

export const ownerStatsService = {
  async dashboard(venueIds: number[]): Promise<OwnerStats> {
    const ids = sqlIdList(venueIds);
    const today = todayVN();
    const month = today.slice(0, 7);
    const prevMonth = addDays(`${month}-01`, -1).slice(0, 7);
    const todayTotals = await totals(ids, 'date = ?', today);
    const monthTotals = await totals(ids, 'substr(date,1,7) = ?', month);
    const now = nowVN();

    return {
      today: {
        revenue: todayTotals.revenue,
        bookings: todayTotals.n,
        occupancy: await occupancy(ids, today, today, 1),
      },
      month: {
        revenue: monthTotals.revenue,
        bookings: monthTotals.n,
        commission: monthTotals.commission,
        net: monthTotals.revenue - monthTotals.commission,
        no_show: await countStatus(ids, 'no_show', month),
        cancelled: await countStatus(ids, 'cancelled', month),
      },
      prev_month: { revenue: (await totals(ids, 'substr(date,1,7) = ?', prevMonth)).revenue },
      pending:
        (
          await queryOne<{ n: number }>(
            `SELECT COUNT(*) AS n FROM bookings WHERE venue_id IN (${ids}) AND status = 'pending'`,
          )
        )?.n ?? 0,
      occupancy30: await occupancy(ids, addDays(today, -29), today, 30),
      days: await revenueByDay(ids, today),
      by_court: await queryAll(
        `SELECT c.name, c.sport, v.name AS venue_name, COALESCE(SUM(b.total),0) AS revenue, COUNT(b.id) AS bookings
         FROM courts c JOIN venues v ON v.id = c.venue_id
         LEFT JOIN bookings b ON b.court_id = c.id AND b.status IN ('confirmed','completed') AND substr(b.date,1,7) = ?
         WHERE c.venue_id IN (${ids}) GROUP BY c.id, v.name ORDER BY revenue DESC`,
        month,
      ),
      hours: await busyHours(ids, today),
      sources: await queryAll<{ source: BookingSource; n: number; revenue: number }>(
        `SELECT source, COUNT(*) AS n, COALESCE(SUM(total),0) AS revenue FROM bookings
         WHERE venue_id IN (${ids}) AND ${REVENUE} AND substr(date,1,7) = ? GROUP BY source`,
        month,
      ),
      upcoming: await bookingsRepository.findView(
        `b.venue_id IN (${ids}) AND b.status IN ('pending','confirmed')
         AND (b.date > ? OR (b.date = ? AND b.end_hour > ?)) ORDER BY b.date, b.start_hour LIMIT 8`,
        today,
        today,
        now.hour,
      ),
    };
  },

  async customers(venueIds: number[]): Promise<Customer[]> {
    return await queryAll<Customer>(
      `SELECT customer_phone AS phone, MAX(customer_name) AS name, MAX(user_id) AS user_id, COUNT(*) AS bookings,
         SUM(CASE WHEN status IN ('confirmed','completed') THEN total ELSE 0 END) AS spent,
         SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) AS no_show,
         SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
         MAX(date) AS last_date
       FROM bookings WHERE venue_id IN (${sqlIdList(venueIds)}) AND source != 'block' AND customer_phone != ''
       GROUP BY customer_phone ORDER BY spent DESC LIMIT 300`,
    );
  },

  /**
   * Đối soát tháng: sàn thu hộ tiền đơn thanh toán online, trừ hoa hồng của mọi đơn online.
   * payout âm = chủ sân cần nộp phí cho sàn.
   */
  async payout(orgId: number, month: string): Promise<Payout> {
    const row = (await queryOne<Omit<Payout, 'month' | 'payout' | 'rate'>>(
      `SELECT COUNT(b.id) AS bookings,
         COALESCE(SUM(CASE WHEN b.payment_method IN ('online','corporate') THEN b.total END),0) AS collected,
         COALESCE(SUM(b.total),0) AS gmv, COALESCE(SUM(b.commission),0) AS commission,
         COALESCE(SUM(CASE WHEN b.payment_method NOT IN ('online','corporate') THEN b.service_fee END),0) AS service_fee
       FROM bookings b JOIN venues v ON v.id = b.venue_id
       WHERE v.organization_id = ? AND b.source = 'online' AND b.status IN ('confirmed','completed') AND substr(b.date,1,7) = ?`,
      orgId,
      month,
    )) ?? { bookings: 0, collected: 0, gmv: 0, commission: 0, service_fee: 0 };
    return {
      month,
      ...row,
      payout: row.collected - row.commission - row.service_fee,
      rate: await commissionRateFor(orgId),
    };
  },
};
