import { execute, exists, queryAll } from '../../db/connection.js';

export const favoritesRepository = {
  venueIds: (userId: number): number[] =>
    queryAll<{ venue_id: number }>('SELECT venue_id FROM favorites WHERE user_id = ?', userId).map(
      (x) => x.venue_id,
    ),

  has: (userId: number, venueId: number): boolean =>
    exists('SELECT 1 FROM favorites WHERE user_id = ? AND venue_id = ?', userId, venueId),

  add(userId: number, venueId: number): void {
    execute('INSERT OR IGNORE INTO favorites(user_id, venue_id) VALUES (?,?)', userId, venueId);
  },

  remove(userId: number, venueId: number): void {
    execute('DELETE FROM favorites WHERE user_id = ? AND venue_id = ?', userId, venueId);
  },

  listVenues: (userId: number): { id: number; name: string; address: string; district: string }[] =>
    queryAll(
      `SELECT v.id, v.name, v.address, v.district FROM favorites f JOIN venues v ON v.id = f.venue_id
       WHERE f.user_id = ? AND v.status = 'active'`,
      userId,
    ),
};
