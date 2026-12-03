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
  async listOpen(filters: z.infer<typeof listQuerySchema>, user: UserRow | undefined): Promise<MatchView[]> {
    const rows = (await matchesRepository.listOpen(todayVN())).filter(
      (m) =>
        (!filters.sport || m.sport === filters.sport) &&
        (!filters.district || m.district === filters.district),
    );
    if (!user) return rows;
    const mine = await matchesRepository.myRequestStatuses(user.id);
    return rows.map((m) => ({ ...m, my_request: mine.get(m.id) ?? null, is_host: m.host_id === user.id }));
  },

  async create(user: UserRow, input: z.infer<typeof createMatchSchema>): Promise<void> {
    const booking = await bookingsRepository.findById(input.booking_id);
    if (booking?.user_id !== user.id) return notFound('Không tìm thấy đơn');
    const isActive = booking.status === 'pending' || booking.status === 'confirmed';
    if (!isActive || hoursUntil(booking.date, booking.start_hour) <= 0)
      badRequest('Chỉ tạo kèo cho đơn sắp diễn ra');
    if (await matchesRepository.existsForBooking(booking.id)) badRequest('Đơn này đã có kèo');

    await matchesRepository.create({
      bookingId: booking.id,
      hostId: user.id,
      type: input.type,
      level: input.level || 'TB',
      slots: input.slots_needed,
      pricePerPerson: input.price_per_person,
      note: input.note,
    });
  },

  async join(user: UserRow, matchId: number, message: string): Promise<void> {
    const match = await matchesRepository.findView(matchId);
    if (match?.status !== 'open') return badRequest('Kèo không còn mở');
    if (match.host_id === user.id) badRequest('Bạn là chủ kèo');
    if (await matchesRepository.hasRequested(match.id, user.id)) badRequest('Bạn đã gửi yêu cầu rồi');

    await matchesRepository.createRequest(match.id, user.id, message);
    await notificationsService.notify(
      match.host_id,
      '🙋 Có người muốn tham gia kèo',
      `${user.name}${message ? `: "${message.slice(0, 100)}"` : ''} – ${describe(match)}`,
      '/matches',
    );
  },

  async mine(user: UserRow): Promise<MyMatches> {
    const hosted = await Promise.all(
      (await matchesRepository.listHostedBy(user.id)).map(async (m) => ({
        ...m,
        requests: await matchesRepository.listRequests(m.id),
      })),
    );
    // chỉ lộ SĐT chủ kèo khi đã được nhận
    const joined = await Promise.all(
      (await matchesRepository.listJoinedBy(user.id)).map(async (m) => ({
        ...m,
        host_phone:
          m.my_status === 'accepted' ? ((await usersRepository.findById(m.host_id))?.phone ?? null) : null,
      })),
    );
    return { hosted, joined };
  },

  async respond(user: UserRow, requestId: number, accept: boolean): Promise<void> {
    const request = await matchesRepository.findRequest(requestId);
    if (!request) return notFound();
    const match = await matchesRepository.findView(request.match_id);
    if (match?.host_id !== user.id) return forbidden();
    if (request.status !== 'pending') badRequest('Yêu cầu đã được xử lý');
    if (accept && match.accepted >= match.slots_needed) badRequest('Kèo đã đủ người');

    await matchesRepository.setRequestStatus(request.id, accept ? 'accepted' : 'rejected');
    if (accept && match.accepted + 1 >= match.slots_needed)
      await matchesRepository.setStatus(match.id, 'full');

    await notificationsService.notify(
      request.user_id,
      accept ? '🤝 Bạn đã được nhận vào kèo' : 'Yêu cầu tham gia kèo bị từ chối',
      accept ? `${describe(match)}. SĐT chủ kèo: ${user.phone}` : describe(match),
      '/matches',
    );
  },

  async close(user: UserRow, matchId: number): Promise<void> {
    const match = await matchesRepository.findView(matchId);
    if (match?.host_id !== user.id) return notFound();
    await matchesRepository.setStatus(match.id, 'closed');
  },
};
