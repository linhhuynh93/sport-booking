import type { BookedSlot, Booking, BookingStatus, BookingView, PaymentStatus } from '@sango/shared';
import crypto from 'node:crypto';
import { execute, exists, queryAll, queryOne, type SqlParam } from '../../db/connection.js';

/** SELECT đơn đặt kèm tên sân, cụm sân, đã đánh giá / có kèo chưa */
export const BOOKING_VIEW_SQL = `SELECT b.*, c.name AS court_name, c.sport, v.name AS venue_name, v.address, v.district,
  (SELECT id FROM reviews r WHERE r.booking_id = b.id) AS review_id,
  (SELECT id FROM matches m WHERE m.booking_id = b.id) AS match_id
  FROM bookings b JOIN courts c ON c.id = b.court_id JOIN venues v ON v.id = b.venue_id`;

export type NewBooking = Pick<
  Booking,
  | 'code'
  | 'court_id'
  | 'venue_id'
  | 'user_id'
  | 'customer_name'
  | 'service_fee'
  | 'customer_phone'
  | 'date'
  | 'start_hour'
  | 'end_hour'
  | 'subtotal'
  | 'discount'
  | 'total'
  | 'commission'
  | 'status'
  | 'source'
  | 'payment_method'
  | 'payment_status'
  | 'recurring_group'
  | 'voucher_code'
  | 'note'
  | 'addons_total'
  | 'addons_summary'
  | 'addon_commission'
  | 'corporate_id'
>;

const NEW_BOOKING_COLUMNS: (keyof NewBooking)[] = [
  'code',
  'court_id',
  'venue_id',
  'user_id',
  'customer_name',
  'service_fee',
  'customer_phone',
  'date',
  'start_hour',
  'end_hour',
  'subtotal',
  'discount',
  'total',
  'commission',
  'status',
  'source',
  'payment_method',
  'payment_status',
  'recurring_group',
  'voucher_code',
  'note',
  'addons_total',
  'addons_summary',
  'addon_commission',
  'corporate_id',
];

export const bookingsRepository = {
  findById: async (id: number): Promise<Booking | undefined> =>
    await queryOne<Booking>('SELECT * FROM bookings WHERE id = ?', id),

  findView: async (where: string, ...params: SqlParam[]): Promise<BookingView[]> =>
    await queryAll<BookingView>(`${BOOKING_VIEW_SQL} WHERE ${where}`, ...params),

  listByUser: async (userId: number): Promise<BookingView[]> =>
    await queryAll<BookingView>(
      `${BOOKING_VIEW_SQL} WHERE b.user_id = ? ORDER BY b.date DESC, b.start_hour DESC LIMIT 200`,
      userId,
    ),

  bookedSlots: async (venueId: number, date: string): Promise<BookedSlot[]> =>
    await queryAll<BookedSlot>(
      `SELECT court_id, start_hour, end_hour FROM bookings WHERE venue_id = ? AND date = ? AND status != 'cancelled'`,
      venueId,
      date,
    ),

  async insert(booking: NewBooking): Promise<number> {
    const placeholders = NEW_BOOKING_COLUMNS.map(() => '?').join(',');
    return (
      await execute(
        `INSERT INTO bookings(${NEW_BOOKING_COLUMNS.join(',')}) VALUES (${placeholders})`,
        ...NEW_BOOKING_COLUMNS.map((col) => booking[col]),
      )
    ).lastId;
  },

  async updateStatus(
    id: number,
    changes: { status: BookingStatus; paymentStatus: PaymentStatus; refund: number; noteSuffix?: string },
  ): Promise<void> {
    await execute(
      `UPDATE bookings SET status = ?, payment_status = ?, refund_amount = ?,
       commission = CASE WHEN ? = 'cancelled' THEN 0 ELSE commission END,
       note = note || ?, updated_at = datetime('now') WHERE id = ?`,
      changes.status,
      changes.paymentStatus,
      changes.refund,
      changes.status,
      changes.noteSuffix ?? '',
      id,
    );
  },

  async markPaid(id: number): Promise<void> {
    await execute(
      `UPDATE bookings SET payment_status = 'paid', updated_at = datetime('now') WHERE id = ?`,
      id,
    );
  },

  async generateCode(): Promise<string> {
    for (;;) {
      const code = `SG${crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6)}`;
      if (!(await exists('SELECT 1 FROM bookings WHERE code = ?', code))) return code;
    }
  },
};

export const newRecurringGroup = (): string => `R${crypto.randomBytes(4).toString('hex')}`;
