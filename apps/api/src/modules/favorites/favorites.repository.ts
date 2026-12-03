import { execute, exists, queryAll } from '../../db/connection.js';

export const favoritesRepository = {
  venueIds: async (userId: number): Promise<number[]> =>
    (await queryAll<{ venue_id: number }>('SELECT venue_id FROM favorites WHERE user_id = ?', userId)).map(
      (x) => x.venue_id,
    ),

  has: async (userId: number, venueId: number): Promise<boolean> =>
    await exists('SELECT 1 FROM favorites WHERE user_id = ? AND venue_id = ?', userId, venueId),

  async add(userId: number, venueId: number): Promise<void> {
    await execute(
      'INSERT INTO favorites(user_id, venue_id) VALUES (?,?) ON CONFLICT DO NOTHING',
      userId,
      venueId,
    );
  },

  async remove(userId: number, venueId: number): Promise<void> {
    await execute('DELETE FROM favorites WHERE user_id = ? AND venue_id = ?', userId, venueId);
  },

  listVenues: async (
    userId: number,
  ): Promise<{ id: number; name: string; address: string; district: string }[]> =>
    await queryAll(
      `SELECT v.id, v.name, v.address, v.district FROM favorites f JOIN venues v ON v.id = f.venue_id
       WHERE f.user_id = ? AND v.status = 'active'`,
      userId,
    ),
};
