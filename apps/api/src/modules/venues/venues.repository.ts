import type { Court, Venue, VenueInput, VenueStatus } from '@sango/shared';
import { execute, queryAll, queryOne } from '../../db/connection.js';

/** Dòng venues trong DB: amenities còn là chuỗi JSON */
export type VenueRow = Omit<Venue, 'amenities'> & { amenities: string };

export function toVenue(row: VenueRow): Venue {
  return { ...row, amenities: JSON.parse(row.amenities) as string[] };
}

export const venuesRepository = {
  findById: async (id: number): Promise<VenueRow | undefined> =>
    await queryOne<VenueRow>('SELECT * FROM venues WHERE id = ?', id),

  /** Cụm sân đang nhận khách: cụm đã duyệt và tổ chức không bị khoá */
  listActive: async (): Promise<VenueRow[]> =>
    await queryAll<VenueRow>(
      `SELECT v.* FROM venues v LEFT JOIN organizations o ON o.id = v.organization_id
       WHERE v.status = 'active' AND COALESCE(o.status, 'active') = 'active'`,
    ),

  isOpen: async (venue: VenueRow): Promise<boolean> =>
    venue.status === 'active' &&
    (
      await queryOne<{ status: string }>(
        'SELECT status FROM organizations WHERE id = ?',
        venue.organization_id,
      )
    )?.status === 'active',

  listActiveByOrg: async (orgId: number): Promise<VenueRow[]> =>
    await queryAll<VenueRow>(`SELECT * FROM venues WHERE organization_id = ? AND status = 'active'`, orgId),

  listByOrg: async (orgId: number): Promise<VenueRow[]> =>
    await queryAll<VenueRow>('SELECT * FROM venues WHERE organization_id = ? ORDER BY id', orgId),

  idsByOrg: async (orgId: number): Promise<number[]> =>
    (await queryAll<{ id: number }>('SELECT id FROM venues WHERE organization_id = ?', orgId)).map(
      (v) => v.id,
    ),

  ownerName: async (ownerId: number): Promise<string | undefined> =>
    (await queryOne<{ name: string }>('SELECT name FROM users WHERE id = ?', ownerId))?.name,

  async rating(venueId: number): Promise<{ avg: number | null; n: number }> {
    return (
      (await queryOne<{ avg: number | null; n: number }>(
        'SELECT ROUND(AVG(rating), 1) AS avg, COUNT(*) AS n FROM reviews WHERE venue_id = ? AND hidden = 0',
        venueId,
      )) ?? { avg: null, n: 0 }
    );
  },

  /** creatorId: người tạo (lưu vào owner_id để tương thích ngược) */
  create: async (orgId: number, creatorId: number, v: VenueInput): Promise<number> =>
    (
      await execute(
        `INSERT INTO venues(organization_id, owner_id, name, address, district, lat, lng, description, amenities,
        open_hour, close_hour, peak_start, peak_end, phone, bank_info, auto_confirm, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending')`,
        orgId,
        creatorId,
        ...venueValues(v),
      )
    ).lastId,

  async update(id: number, v: VenueInput): Promise<void> {
    await execute(
      `UPDATE venues SET name=?, address=?, district=?, lat=?, lng=?, description=?, amenities=?, open_hour=?,
        close_hour=?, peak_start=?, peak_end=?, phone=?, bank_info=?, auto_confirm=? WHERE id = ?`,
      ...venueValues(v),
      id,
    );
  },

  async setStatus(id: number, status: VenueStatus): Promise<void> {
    await execute('UPDATE venues SET status = ? WHERE id = ?', status, id);
  },
};

function venueValues(v: VenueInput): (string | number | null)[] {
  return [
    v.name,
    v.address,
    v.district,
    v.lat,
    v.lng,
    v.description,
    JSON.stringify(v.amenities),
    v.open_hour,
    v.close_hour,
    v.peak_start,
    v.peak_end,
    v.phone,
    v.bank_info,
    v.auto_confirm ? 1 : 0,
  ];
}

export const courtsRepository = {
  findById: async (id: number): Promise<Court | undefined> =>
    await queryOne<Court>('SELECT * FROM courts WHERE id = ?', id),

  listActive: async (): Promise<Court[]> => await queryAll<Court>('SELECT * FROM courts WHERE active = 1'),

  listByVenue: async (venueId: number, onlyActive = false): Promise<Court[]> =>
    await queryAll<Court>(
      `SELECT * FROM courts WHERE venue_id = ? ${onlyActive ? 'AND active = 1' : ''} ORDER BY active DESC, sport, name`,
      venueId,
    ),

  create: async (venueId: number, c: Omit<Court, 'id' | 'venue_id'>): Promise<number> =>
    (
      await execute(
        'INSERT INTO courts(venue_id, name, sport, surface, price, peak_price, weekend_price, active) VALUES (?,?,?,?,?,?,?,?)',
        venueId,
        c.name,
        c.sport,
        c.surface,
        c.price,
        c.peak_price,
        c.weekend_price,
        c.active,
      )
    ).lastId,

  async update(id: number, c: Omit<Court, 'id' | 'venue_id'>): Promise<void> {
    await execute(
      'UPDATE courts SET name=?, sport=?, surface=?, price=?, peak_price=?, weekend_price=?, active=? WHERE id = ?',
      c.name,
      c.sport,
      c.surface,
      c.price,
      c.peak_price,
      c.weekend_price,
      c.active,
      id,
    );
  },
};
