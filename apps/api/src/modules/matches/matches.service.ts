/** Ghép kèo: đăng tin tìm người / tìm đối, xin tham gia, duyệt */
import type { MatchView, MyMatches } from '@sango/shared';
import { badRequest, forbidden, notFound } from '../../lib/errors.js';
import { formatSlot } from '../../lib/format.js';
import { hoursUntil, todayVN } from '../../lib/time.js';
import { idSchema, optional, textSchema, z } from '../../lib/validation.js';
import { bookingsRepository } from '../bookings/bookings.repository.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { usersRepository, type UserRow } from '../users/users.repository.js';
import { matchesRepository } from './matches.repository.js';

export const listQuerySchema = z.object({
  sport: optional(z.string().max(20)),
  district: optional(z.string().max(40)),
});

export const createMatchSchema = z.object({
  booking_id: idSchema,
  type: z.enum(['players', 'opponent']).default('players'),
  level: z.string().trim().max(20).default('TB'),
  slots_needed: z.coerce.number().int().min(1).max(30).default(1),
  price_per_person: z.coerce.number().int().min(0).default(0),
  note: textSchema(500),
});

export const joinSchema = z.object({ message: textSchema(300) });

const describe = (m: MatchView): string =>
  `${m.venue_name} – ${m.court_name}, ${formatSlot(m.date, m.start_hour, m.end_hour)}`;

export const matchesService = {
  listOpen(filters: z.infer<typeof listQuerySchema>, user: UserRow | undefined): MatchView[] {
    const rows = matchesRepository
      .listOpen(todayVN())
      .filter(
        (m) =>
          (!filters.sport || m.sport === filters.sport) &&
          (!filters.district || m.district === filters.district),
      );
    if (!user) return rows;
    const mine = matchesRepository.myRequestStatuses(user.id);
    return rows.map((m) => ({ ...m, my_request: mine.get(m.id) ?? null, is_host: m.host_id === user.id }));
  },

  create(user: UserRow, input: z.infer<typeof createMatchSchema>): void {
    const booking = bookingsRepository.findById(input.booking_id);
    if (booking?.user_id !== user.id) return notFound('Không tìm thấy đơn');
    const isActive = booking.status === 'pending' || booking.status === 'confirmed';
    if (!isActive || hoursUntil(booking.date, booking.start_hour) <= 0)
      badRequest('Chỉ tạo kèo cho đơn sắp diễn ra');
    if (matchesRepository.existsForBooking(booking.id)) badRequest('Đơn này đã có kèo');

    matchesRepository.create({
      bookingId: booking.id,
      hostId: user.id,
      type: input.type,
      level: input.level || 'TB',
      slots: input.slots_needed,
      pricePerPerson: input.price_per_person,
      note: input.note,
    });
  },

  join(user: UserRow, matchId: number, message: string): void {
    const match = matchesRepository.findView(matchId);
    if (match?.status !== 'open') return badRequest('Kèo không còn mở');
    if (match.host_id === user.id) badRequest('Bạn là chủ kèo');
    if (matchesRepository.hasRequested(match.id, user.id)) badRequest('Bạn đã gửi yêu cầu rồi');

    matchesRepository.createRequest(match.id, user.id, message);
    notificationsService.notify(
      match.host_id,
      '🙋 Có người muốn tham gia kèo',
      `${user.name}${message ? `: "${message.slice(0, 100)}"` : ''} – ${describe(match)}`,
      '/matches',
    );
  },

  mine(user: UserRow): MyMatches {
    const hosted = matchesRepository
      .listHostedBy(user.id)
      .map((m) => ({ ...m, requests: matchesRepository.listRequests(m.id) }));
    // chỉ lộ SĐT chủ kèo khi đã được nhận
    const joined = matchesRepository.listJoinedBy(user.id).map((m) => ({
      ...m,
      host_phone: m.my_status === 'accepted' ? (usersRepository.findById(m.host_id)?.phone ?? null) : null,
    }));
    return { hosted, joined };
  },

  respond(user: UserRow, requestId: number, accept: boolean): void {
    const request = matchesRepository.findRequest(requestId);
    if (!request) return notFound();
    const match = matchesRepository.findView(request.match_id);
    if (match?.host_id !== user.id) return forbidden();
    if (request.status !== 'pending') badRequest('Yêu cầu đã được xử lý');
    if (accept && match.accepted >= match.slots_needed) badRequest('Kèo đã đủ người');

    matchesRepository.setRequestStatus(request.id, accept ? 'accepted' : 'rejected');
    if (accept && match.accepted + 1 >= match.slots_needed) matchesRepository.setStatus(match.id, 'full');

    notificationsService.notify(
      request.user_id,
      accept ? '🤝 Bạn đã được nhận vào kèo' : 'Yêu cầu tham gia kèo bị từ chối',
      accept ? `${describe(match)}. SĐT chủ kèo: ${user.phone}` : describe(match),
      '/matches',
    );
  },

  close(user: UserRow, matchId: number): void {
    const match = matchesRepository.findView(matchId);
    if (match?.host_id !== user.id) return notFound();
    matchesRepository.setStatus(match.id, 'closed');
  },
};
