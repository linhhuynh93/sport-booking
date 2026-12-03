import type { Review } from '@sango/shared';
import { execute, exists, queryAll, queryOne, sqlIdList } from '../../db/connection.js';

const REVIEW_VIEW_SQL = `SELECT r.*, u.name AS user_name, v.name AS venue_name
  FROM reviews r JOIN users u ON u.id = r.user_id JOIN venues v ON v.id = r.venue_id`;

export const reviewsRepository = {
  findById: async (id: number): Promise<Review | undefined> =>
    await queryOne<Review>(`${REVIEW_VIEW_SQL} WHERE r.id = ?`, id),

  existsForBooking: async (bookingId: number): Promise<boolean> =>
    await exists('SELECT 1 FROM reviews WHERE booking_id = ?', bookingId),

  listByVenue: async (venueId: number): Promise<Review[]> =>
    await queryAll<Review>(
      `${REVIEW_VIEW_SQL} WHERE r.venue_id = ? AND r.hidden = 0 ORDER BY r.id DESC LIMIT 30`,
      venueId,
    ),

  listByVenues: async (venueIds: number[]): Promise<Review[]> =>
    await queryAll<Review>(
      `${REVIEW_VIEW_SQL} WHERE r.venue_id IN (${sqlIdList(venueIds)}) ORDER BY r.id DESC LIMIT 200`,
    ),

  listAll: async (): Promise<Review[]> =>
    await queryAll<Review>(`${REVIEW_VIEW_SQL} ORDER BY r.id DESC LIMIT 300`),

  async create(data: {
    venueId: number;
    userId: number;
    bookingId: number;
    rating: number;
    comment: string;
  }): Promise<void> {
    await execute(
      'INSERT INTO reviews(venue_id, user_id, booking_id, rating, comment) VALUES (?,?,?,?,?)',
      data.venueId,
      data.userId,
      data.bookingId,
      data.rating,
      data.comment,
    );
  },

  async setReply(id: number, reply: string | null): Promise<void> {
    await execute('UPDATE reviews SET reply = ? WHERE id = ?', reply, id);
  },

  async setHidden(id: number, hidden: boolean): Promise<void> {
    await execute('UPDATE reviews SET hidden = ? WHERE id = ?', hidden ? 1 : 0, id);
  },
};
