import type { JoinedMatch, MatchRequestView, MatchView, RequestStatus } from '@sango/shared';
import { execute, exists, queryAll, queryOne } from '../../db/connection.js';

const MATCH_VIEW_SQL = `SELECT m.*, b.date, b.start_hour, b.end_hour, b.total AS court_total, c.sport, c.name AS court_name,
  v.id AS venue_id, v.name AS venue_name, v.district, v.address, u.name AS host_name,
  (SELECT COUNT(*) FROM match_requests mr WHERE mr.match_id = m.id AND mr.status = 'accepted') AS accepted
  FROM matches m
  JOIN bookings b ON b.id = m.booking_id
  JOIN courts c ON c.id = b.court_id
  JOIN venues v ON v.id = b.venue_id
  JOIN users u ON u.id = m.host_id`;

export interface MatchRequestRow {
  id: number;
  match_id: number;
  user_id: number;
  status: RequestStatus;
}

export const matchesRepository = {
  findView: (id: number): MatchView | undefined =>
    queryOne<MatchView>(`${MATCH_VIEW_SQL} WHERE m.id = ?`, id),

  existsForBooking: (bookingId: number): boolean =>
    exists('SELECT 1 FROM matches WHERE booking_id = ?', bookingId),

  listOpen: (today: string): MatchView[] =>
    queryAll<MatchView>(
      `${MATCH_VIEW_SQL} WHERE m.status = 'open' AND b.status IN ('pending','confirmed') AND b.date >= ?
       ORDER BY b.date, b.start_hour`,
      today,
    ),

  openAtVenue: (venueId: number, today: string): MatchView[] =>
    queryAll<MatchView>(
      `${MATCH_VIEW_SQL} WHERE b.venue_id = ? AND m.status = 'open' AND b.date >= ? ORDER BY b.date, b.start_hour LIMIT 5`,
      venueId,
      today,
    ),

  listHostedBy: (userId: number): MatchView[] =>
    queryAll<MatchView>(`${MATCH_VIEW_SQL} WHERE m.host_id = ? ORDER BY b.date DESC LIMIT 50`, userId),

  listJoinedBy: (userId: number): Omit<JoinedMatch, 'host_phone'>[] =>
    queryAll(
      `${MATCH_VIEW_SQL.replace('FROM matches m', ', mr.status AS my_status, mr.id AS request_id FROM matches m')}
       JOIN match_requests mr ON mr.match_id = m.id WHERE mr.user_id = ? ORDER BY b.date DESC LIMIT 50`,
      userId,
    ),

  create(data: {
    bookingId: number;
    hostId: number;
    type: string;
    level: string;
    slots: number;
    pricePerPerson: number;
    note: string;
  }): void {
    execute(
      'INSERT INTO matches(booking_id, host_id, type, level, slots_needed, price_per_person, note) VALUES (?,?,?,?,?,?,?)',
      data.bookingId,
      data.hostId,
      data.type,
      data.level,
      data.slots,
      data.pricePerPerson,
      data.note,
    );
  },

  setStatus(id: number, status: 'open' | 'full' | 'closed'): void {
    execute('UPDATE matches SET status = ? WHERE id = ?', status, id);
  },

  closeByBooking(bookingId: number): void {
    execute(`UPDATE matches SET status = 'closed' WHERE booking_id = ?`, bookingId);
  },

  /** Đóng các kèo của đơn đã kết thúc/huỷ */
  closeFinished(): void {
    execute(`UPDATE matches SET status = 'closed' WHERE status != 'closed' AND booking_id IN
      (SELECT id FROM bookings WHERE status IN ('cancelled','completed','no_show'))`);
  },

  // ----- yêu cầu tham gia -----
  myRequestStatuses: (userId: number): Map<number, RequestStatus> =>
    new Map(
      queryAll<{ match_id: number; status: RequestStatus }>(
        'SELECT match_id, status FROM match_requests WHERE user_id = ?',
        userId,
      ).map((r) => [r.match_id, r.status]),
    ),

  findRequest: (id: number): MatchRequestRow | undefined =>
    queryOne<MatchRequestRow>('SELECT * FROM match_requests WHERE id = ?', id),

  hasRequested: (matchId: number, userId: number): boolean =>
    exists('SELECT 1 FROM match_requests WHERE match_id = ? AND user_id = ?', matchId, userId),

  listRequests: (matchId: number): MatchRequestView[] =>
    queryAll<MatchRequestView>(
      `SELECT mr.*, u.name, u.phone, u.reputation FROM match_requests mr JOIN users u ON u.id = mr.user_id
       WHERE mr.match_id = ? ORDER BY mr.id`,
      matchId,
    ),

  createRequest(matchId: number, userId: number, message: string): void {
    execute(
      'INSERT INTO match_requests(match_id, user_id, message) VALUES (?,?,?)',
      matchId,
      userId,
      message,
    );
  },

  setRequestStatus(id: number, status: RequestStatus): void {
    execute('UPDATE match_requests SET status = ? WHERE id = ?', status, id);
  },
};
