/** Nghiệp vụ đặt sân của người chơi: báo giá, đặt, huỷ */
import { organizationsRepository } from '../organizations/organizations.repository.js';
import { NOTIFY, organizationsService } from '../organizations/organizations.service.js';
import type { CancelResponse, Court, CreateBookingResponse, QuoteResponse, Voucher } from '@sango/shared';
import { transaction } from '../../db/connection.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { formatMoney, formatSlot } from '../../lib/format.js';
import { addDays, hoursUntil, todayVN } from '../../lib/time.js';
import { BOOKING_RULES } from '../catalog/rules.js';
import { matchesRepository } from '../matches/matches.repository.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { settingsRepository } from '../settings/settings.repository.js';
import type { UserRow } from '../users/users.repository.js';
import { courtsRepository, venuesRepository, type VenueRow } from '../venues/venues.repository.js';
import { vouchersService } from '../vouchers/vouchers.service.js';
import { vouchersRepository } from '../vouchers/vouchers.repository.js';
import { assertNoConflicts, assertValidSlot, hasConflict, weeklyDates } from './availability.js';
import type { CreateBookingInput, QuoteInput } from './bookings.schemas.js';
import { bookingsRepository, newRecurringGroup } from './bookings.repository.js';
import { commissionRateFor } from '../billing/billing.service.js';
import { calcSubtotal, commissionOf } from './pricing.js';
import { priceAddons } from '../addons/addons.js';
import { corporateService } from '../corporate/corporate.js';
import { isPlus, maxDaysAhead } from '../membership/membership.js';

/** Lấy sân + cụm sân và kiểm tra khung giờ */
async function loadSlot(input: Pick<QuoteInput, 'court_id' | 'date' | 'start_hour' | 'end_hour'>): Promise<{
  court: Court;
  venue: VenueRow;
}> {
  const court = await courtsRepository.findById(input.court_id);
  if (!court) return notFound('Không tìm thấy sân');
  const venue = await venuesRepository.findById(court.venue_id);
  if (!venue) return notFound('Không tìm thấy cụm sân');
  assertValidSlot(venue, court, { date: input.date, start: input.start_hour, end: input.end_hour });
  return { court, venue };
}

export const bookingsService = {
  async quote(input: QuoteInput, user?: UserRow): Promise<QuoteResponse> {
    const { court, venue } = await loadSlot(input);
    const { date, start_hour: start, end_hour: end } = input;
    const subtotal = calcSubtotal(court, venue, date, start, end);

    let discount = 0;
    let voucherError: string | null = null;
    if (input.voucher_code) {
      try {
        discount = (await vouchersService.apply(input.voucher_code, venue.id, subtotal)).discount;
      } catch (error) {
        voucherError = error instanceof Error ? error.message : 'Mã không hợp lệ';
      }
    }
    const sessions = await Promise.all(
      weeklyDates(date, input.repeat_weeks).map(async (d) => ({
        date: d,
        subtotal: calcSubtotal(court, venue, d, start, end),
        available: !(await hasConflict(court.id, { date: d, start, end })),
      })),
    );
    const total = sessions.reduce((sum, s) => sum + s.subtotal, 0) - discount;
    const plus = isPlus(user);
    const serviceFee = plus ? 0 : settingsRepository.get().service_fee * sessions.length;
    const addonsTotal = (await priceAddons(venue.id, input.addons)).total * sessions.length;
    return {
      subtotal,
      discount,
      voucher_error: voucherError,
      sessions,
      total,
      service_fee: serviceFee,
      addons_total: addonsTotal,
      plus_member: plus,
      grand_total: total + addonsTotal + serviceFee,
    };
  },

  async create(user: UserRow, input: CreateBookingInput): Promise<CreateBookingResponse> {
    const { court, venue } = await loadSlot(input);
    const settings = settingsRepository.get();
    const { date, start_hour: start, end_hour: end } = input;

    if (!(await venuesRepository.isOpen(venue))) badRequest('Cụm sân đang tạm ngưng nhận đặt');
    if (await organizationsRepository.roleOf(venue.organization_id, user.id)) {
      badRequest('Bạn là thành viên tổ chức quản lý sân này – hãy dùng trang Chủ sân để nhập lịch');
    }
    const daysAhead = maxDaysAhead(user);
    if (date > addDays(todayVN(), daysAhead)) {
      badRequest(
        `Chỉ được đặt trước tối đa ${daysAhead} ngày${isPlus(user) ? '' : ' (hội viên SanGo+ được đặt xa hơn)'}`,
      );
    }
    if (user.reputation < BOOKING_RULES.lowReputation && input.payment_method === 'cash') {
      badRequest('Tài khoản có điểm uy tín thấp (do bỏ sân nhiều lần) cần thanh toán trước khi đặt');
    }
    const customerName = input.customer_name || user.name;
    const customerPhone = input.customer_phone || user.phone;
    const status = venue.auto_confirm ? 'confirmed' : 'pending';
    // hoa hồng theo gói dịch vụ của tổ chức (Pro/Doanh nghiệp thấp hơn)
    const commissionRate = await commissionRateFor(venue.organization_id);
    const serviceFee = isPlus(user) ? 0 : settings.service_fee;
    const addons = await priceAddons(venue.id, input.addons);
    const addonCommission = commissionOf(addons.total, settings.addon_commission_rate);
    const byCorporate = input.payment_method === 'corporate';
    const prepaid = input.payment_method === 'online' || byCorporate;

    const created = await transaction(async () => {
      const dates = weeklyDates(date, input.repeat_weeks);
      await assertNoConflicts(court.id, dates, start, end);
      const group = dates.length > 1 ? newRecurringGroup() : null;
      let usedVoucher: Voucher | null = null;

      const rows = await Promise.all(
        dates.map(async (d, index) => {
          const subtotal = calcSubtotal(court, venue, d, start, end);
          // voucher chỉ áp dụng cho buổi đầu tiên
          const applied =
            index === 0 && input.voucher_code
              ? await vouchersService.apply(input.voucher_code, venue.id, subtotal)
              : null;
          if (applied) usedVoucher = applied.voucher;
          const discount = applied?.discount ?? 0;
          const courtTotal = subtotal - discount;
          const total = courtTotal + addons.total;
          const corporateId = byCorporate ? await corporateService.charge(user.id, total + serviceFee) : null;
          const code = await bookingsRepository.generateCode();
          const id = await bookingsRepository.insert({
            code,
            court_id: court.id,
            venue_id: venue.id,
            user_id: user.id,
            customer_name: customerName,
            customer_phone: customerPhone,
            date: d,
            start_hour: start,
            end_hour: end,
            subtotal,
            discount,
            total,
            commission: commissionOf(courtTotal, commissionRate) + addonCommission,
            service_fee: serviceFee,
            status,
            source: 'online',
            payment_method: input.payment_method,
            payment_status: prepaid ? 'paid' : 'unpaid',
            recurring_group: group,
            voucher_code: applied ? applied.voucher.code : null,
            note: input.note,
            addons_total: addons.total,
            addons_summary: addons.summary,
            addon_commission: addonCommission,
            corporate_id: corporateId,
          });
          return { id, code, date: d, total };
        }),
      );

      const voucher = usedVoucher as Voucher | null;
      if (voucher) await vouchersRepository.consume(voucher.id);
      return rows;
    });

    const when = `${formatSlot(date, start, end)}${created.length > 1 ? ` (lặp ${created.length} tuần)` : ''}`;
    await organizationsService.notifyVenueTeam(venue.id, NOTIFY.bookings, {
      title: status === 'pending' ? '🔔 Đơn đặt sân mới cần xác nhận' : '🔔 Có đơn đặt sân mới',
      body: `${customerName} đặt ${court.name} – ${venue.name}, ${when}.`,
      link: '/owner/bookings',
    });
    await notificationsService.notify(
      user.id,
      status === 'confirmed' ? '✅ Đặt sân thành công' : '⏳ Đã gửi yêu cầu đặt sân',
      `${court.name} – ${venue.name}, ${when}.${status === 'pending' ? ' Chờ chủ sân xác nhận.' : ''}`,
      '/bookings',
    );
    return {
      bookings: created,
      status,
      bank_info: input.payment_method === 'transfer' ? venue.bank_info : null,
    };
  },

  async cancel(user: UserRow, bookingId: number, reason: string): Promise<CancelResponse> {
    const booking = await bookingsRepository.findById(bookingId);
    if (booking?.user_id !== user.id) return notFound('Không tìm thấy đơn');
    if (booking.status !== 'pending' && booking.status !== 'confirmed') badRequest('Đơn này không thể huỷ');

    const settings = settingsRepository.get();
    const hoursLeft = hoursUntil(booking.date, booking.start_hour);
    if (hoursLeft < settings.cancel_min_hours) {
      badRequest(
        `Không thể huỷ khi còn dưới ${settings.cancel_min_hours} giờ trước giờ chơi. Vui lòng liên hệ chủ sân.`,
      );
    }

    // chính sách hoàn tiền: huỷ đủ sớm → 100%, muộn hơn → 50%
    let refund = 0;
    let paymentStatus = booking.payment_status;
    if (booking.payment_status === 'paid') {
      refund = hoursLeft >= settings.full_refund_hours ? booking.total : Math.round(booking.total / 2);
      paymentStatus = refund === booking.total ? 'refunded' : 'partial_refund';
      if (booking.corporate_id != null) await corporateService.refund(booking.corporate_id, refund);
    }
    await bookingsRepository.updateStatus(booking.id, {
      status: 'cancelled',
      paymentStatus,
      refund,
      noteSuffix: reason ? ` [Lý do huỷ: ${reason}]` : '',
    });
    await matchesRepository.closeByBooking(booking.id);

    await organizationsService.notifyVenueTeam(booking.venue_id, NOTIFY.bookings, {
      title: '❌ Khách huỷ đơn',
      body: `Đơn ${booking.code} (${formatSlot(booking.date, booking.start_hour, booking.end_hour)}) đã bị khách huỷ.`,
      link: '/owner/bookings',
    });
    return {
      ok: true,
      refund,
      message: refund
        ? `${booking.corporate_id != null ? 'Đã hoàn vào tài khoản doanh nghiệp' : 'Bạn sẽ được hoàn'} ${formatMoney(refund)}`
        : '',
    };
  },
};
