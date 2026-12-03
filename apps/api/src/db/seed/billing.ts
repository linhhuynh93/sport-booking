/** Dữ liệu mẫu cho gói dịch vụ, đẩy top, hoá đơn và phí tiện ích */
import { execute, queryAll } from '../connection.js';
import { addDays } from '../../lib/time.js';

interface SeedInvoice {
  org: number;
  kind: 'plan' | 'boost';
  item: string;
  description: string;
  venue: number | null;
  days: number;
  amount: number;
  status: 'pending' | 'paid';
  /** số ngày trước hôm nay */
  ago: number;
}

export function seedBilling(orgIds: number[], today: string): void {
  const [thanhcong = 0, daiduong = 0, binhminh = 0] = orgIds;
  const firstVenue = (orgId: number): number =>
    queryAll<{ id: number }>('SELECT id FROM venues WHERE organization_id = ? ORDER BY id LIMIT 1', orgId)[0]
      ?.id ?? 0;

  // Thành Công: Doanh nghiệp, Đại Dương: Pro, Bình Minh: Miễn phí
  execute(
    `UPDATE organizations SET plan = 'business', plan_expires_at = ? WHERE id = ?`,
    addDays(today, 48),
    thanhcong,
  );
  execute(
    `UPDATE organizations SET plan = 'pro', plan_expires_at = ? WHERE id = ?`,
    addDays(today, 29),
    daiduong,
  );

  const featured: [number, number] = [firstVenue(daiduong), firstVenue(thanhcong)];
  execute('UPDATE venues SET featured_until = ? WHERE id = ?', addDays(today, 5), featured[0]);
  execute('UPDATE venues SET featured_until = ? WHERE id = ?', addDays(today, 22), featured[1]);

  const invoices: SeedInvoice[] = [
    {
      org: thanhcong,
      kind: 'plan',
      item: 'business',
      description: 'Gói Doanh nghiệp – 3 tháng',
      venue: null,
      days: 90,
      amount: 2_397_000,
      status: 'paid',
      ago: 42,
    },
    {
      org: daiduong,
      kind: 'plan',
      item: 'pro',
      description: 'Gói Pro – 1 tháng',
      venue: null,
      days: 30,
      amount: 299_000,
      status: 'paid',
      ago: 1,
    },
    {
      org: thanhcong,
      kind: 'boost',
      item: 'boost30',
      description: 'Nổi bật 30 ngày',
      venue: featured[1],
      days: 30,
      amount: 239_000,
      status: 'paid',
      ago: 8,
    },
    {
      org: daiduong,
      kind: 'boost',
      item: 'boost7',
      description: 'Nổi bật 7 ngày',
      venue: featured[0],
      days: 7,
      amount: 89_000,
      status: 'paid',
      ago: 2,
    },
    {
      org: binhminh,
      kind: 'plan',
      item: 'pro',
      description: 'Gói Pro – 3 tháng',
      venue: null,
      days: 90,
      amount: 897_000,
      status: 'pending',
      ago: 0,
    },
  ];
  invoices.forEach((inv, i) => {
    const created = `${addDays(today, -inv.ago)} 09:${String(10 + i)}:00`;
    execute(
      `INSERT INTO invoices(code, organization_id, kind, item, description, venue_id, days, amount, status, created_at, paid_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      `HD${String(100001 + i)}`,
      inv.org,
      inv.kind,
      inv.item,
      inv.description,
      inv.venue,
      inv.days,
      inv.amount,
      inv.status,
      created,
      inv.status === 'paid' ? created : null,
    );
  });

  // phí tiện ích 2.000đ cho đơn online mẫu
  execute(`UPDATE bookings SET service_fee = 2000 WHERE source = 'online'`);
}
