/** Chủ sân xử lý đơn: nhập khách vãng lai/khoá lịch, đổi trạng thái */
import type { Booking, BookingStatus } from '@sango/shared';
import { transaction } from '../../db/connection.js';
import { badRequest } from '../../lib/errors.js';
import { formatMoney } from '../../lib/format.js';
import { dateSchema, hourSchema, idSchema, textSchema, z } from '../../lib/validation.js';
import { assertNoConflicts, assertValidSlot, weeklyDates } from '../bookings/availability.js';
import { bookingsRepository, newRecurringGroup } from '../bookings/bookings.repository.js';
import { calcSubtotal } from '../bookings/pricing.js';
import { BOOKING_STATUS, OWNER_TRANSITIONS } from '../catalog/catalog.js';
import { BOOKING_RULES } from '../catalog/rules.js';
import { matchesRepository } from '../matches/matches.repository.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { usersRepository } from '../users/users.repository.js';
import type { OrgContext } from './org-context.js';
import { corporateService } from '../corporate/corporate.js';
import { ownBooking, ownCourt } from './ownership.js';

export const walkinSchema = z
  .object({
    court_id: idSchema,
    date: dateSchema,
    start_hour: hourSchema,
    end_hour: hourSchema,
    source: z.enum(['walkin', 'block']).default('walkin'),
    customer_name: textSchema(80),
    customer_phone: textSchema(20),
    total: z
      .preprocess((v) => (v === '' ? null : v), z.coerce.number().int().min(0).nullable())
      .default(null),
    paid: z.boolean().default(false),
    repeat_weeks: z.coerce.number().int().min(1).max(BOOKING_RULES.maxRepeatWeeks).default(1),
    note: textSchema(300),
  })
  .refine((v) => v.source === 'block' || v.customer_name, {
    error: 'Vui lòng nhập tên khách',
    path: ['customer_name'],
  });

export const statusChangeSchema = z.object({
  status: z.enum(['confirmed', 'completed', 'cancelled', 'no_show']),
  reason: textSchema(200),
});

const PLAYER_MESSAGES: Record<string, (b: Booking, extra: string) => [string, string]> = {
  confirmed: (b) => [
    '✅ Chủ sân đã xác nhận đơn',
    `Đơn ${b.code}: ${b.start_hour}h-${b.end_hour}h ngày ${b.date}. Hẹn gặp bạn!`,
  ],
  cancelled: (b, extra) => ['❌ Chủ sân đã huỷ đơn', `Đơn ${b.code} ngày ${b.date} đã bị huỷ.${extra}`],
  completed: (b) => ['🏁 Hoàn thành buổi chơi', `Hãy đánh giá sân cho đơn ${b.code} nhé!`],
  no_show: (b) => [
    '⚠️ Bạn bị đánh dấu không đến sân',
    `Đơn ${b.code}. Điểm uy tín bị trừ ${BOOKING_RULES.noShowPenalty}.`,
  ],
};

export const ownerBookingsService = {
  async createWalkin(ctx: OrgContext, input: z.infer<typeof walkinSchema>): Promise<number> {
    const { court, venue } = await ownCourt(ctx, input.court_id);
    const { date, start_hour: start, end_hour: end } = input;
    assertValidSlot(venue, court, { date, start, end }, true);
    const isBlock = input.source === 'block';

    return await transaction(async () => {
      const dates = weeklyDates(date, input.repeat_weeks);
      await assertNoConflicts(court.id, dates, start, end);
      const group = dates.length > 1 ? newRecurringGroup() : null;
      for (const d of dates) {
        const price = isBlock ? 0 : (input.total ?? calcSubtotal(court, venue, d, start, end));
        await bookingsRepository.insert({
          service_fee: 0,
          code: await bookingsRepository.generateCode(),
          court_id: court.id,
          venue_id: venue.id,
          user_id: null,
          customer_name: input.customer_name || 'Khoá lịch',
          customer_phone: input.customer_phone,
          date: d,
          start_hour: start,
          end_hour: end,
          subtotal: price,
          discount: 0,
          total: price,
          commission: 0, // đơn chủ sân tự nhập không tính phí sàn
          status: 'confirmed',
          source: input.source,
          payment_method: 'cash',
          payment_status: input.paid ? 'paid' : 'unpaid',
          recurring_group: group,
          voucher_code: null,
          note: input.note,
          addons_total: 0,
          addons_summary: '',
          addon_commission: 0,
          corporate_id: null,
        });
      }
      return dates.length;
    });
  },

  async changeStatus(ctx: OrgContext, bookingId: number, to: BookingStatus, reason: string): Promise<void> {
    const booking = await ownBooking(ctx, bookingId);
    const allowed = OWNER_TRANSITIONS[booking.status] ?? [];
    if (!allowed.includes(to)) {
      badRequest(`Không thể chuyển từ "${BOOKING_STATUS[booking.status]}" sang "${BOOKING_STATUS[to]}"`);
    }

    let paymentStatus = booking.payment_status;
    let refund = booking.refund_amount;
    const refundOnline =
      to === 'cancelled' && booking.payment_status === 'paid' && booking.source === 'online';
    if (refundOnline) {
      paymentStatus = 'refunded';
      refund = booking.total;
      if (booking.corporate_id != null) await corporateService.refund(booking.corporate_id, refund);
    }
    if (to === 'completed' && paymentStatus === 'unpaid') paymentStatus = 'paid';
    const noteSuffix = to === 'cancelled' && reason ? ` [Sân huỷ: ${reason}]` : '';
    await bookingsRepository.updateStatus(booking.id, { status: to, paymentStatus, refund, noteSuffix });

    if (to === 'cancelled') await matchesRepository.closeByBooking(booking.id);
    if (booking.user_id == null) return;

    // điểm uy tín: bị trừ khi bùng, hoàn lại nếu chủ sân sửa nhầm
    if (to === 'no_show')
      await usersRepository.adjustReputation(booking.user_id, -BOOKING_RULES.noShowPenalty);
    if (booking.status === 'no_show')
      await usersRepository.adjustReputation(booking.user_id, BOOKING_RULES.noShowPenalty);

    const refundText = refund && to === 'cancelled' ? ` Hoàn ${formatMoney(refund)}.` : '';
    const message = PLAYER_MESSAGES[to];
    if (message) {
      const [title, body] = message(booking, `${noteSuffix}${refundText}`);
      await notificationsService.notify(booking.user_id, title, body, '/bookings');
    }
  },

  async markPaid(ctx: OrgContext, bookingId: number): Promise<void> {
    await bookingsRepository.markPaid((await ownBooking(ctx, bookingId)).id);
  },
};
