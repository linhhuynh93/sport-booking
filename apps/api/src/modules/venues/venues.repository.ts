import type { Court, Venue, VenueInput, VenueStatus } from '@sango/shared';
import { execute, queryAll, queryOne } from '../../db/connection.js';

/** Dòng venues trong DB: amenities còn là chuỗi JSON */
export type VenueRow = Omit<Venue, 'amenities'> & { amenities: string };

export function toVenue(row: VenueRow): Venue {
  return { ...row, amenities: JSON.parse(row.amenities) as string[] };
}

export const venuesRepository = {
  findById: (id: number): VenueRow | undefined => queryOne<VenueRow>('SELECT * FROM venues WHERE id = ?', id),

  /** Cụm sân đang nhận khách: cụm đã duyệt và tổ chức không bị khoá */
  listActive: (): VenueRow[] =>
    queryAll<VenueRow>(
      `SELECT v.* FROM venues v LEFT JOIN organizations o ON o.id = v.organization_id
       WHERE v.status = 'active' AND COALESCE(o.status, 'active') = 'active'`,
    ),

  isOpen: (venue: VenueRow): boolean =>
    venue.status === 'active' &&
    queryOne<{ status: string }>('SELECT status FROM organizations WHERE id = ?', venue.organization_id)
      ?.status === 'active',

  listActiveByOrg: (orgId: number): VenueRow[] =>
    queryAll<VenueRow>(`SELECT * FROM venues WHERE organization_id = ? AND status = 'active'`, orgId),

  listByOrg: (orgId: number): VenueRow[] =>
    queryAll<VenueRow>('SELECT * FROM venues WHERE organization_id = ? ORDER BY id', orgId),

  idsByOrg: (orgId: number): number[] =>
    queryAll<{ id: number }>('SELECT id FROM venues WHERE organization_id = ?', orgId).map((v) => v.id),

  ownerName: (ownerId: number): string | undefined =>
    queryOne<{ name: string }>('SELECT name FROM users WHERE id = ?', ownerId)?.name,

  rating(venueId: number): { avg: number | null; n: number } {
    return (
      queryOne<{ avg: number | null; n: number }>(
        'SELECT ROUND(AVG(rating), 1) AS avg, COUNT(*) AS n FROM reviews WHERE venue_id = ? AND hidden = 0',
        venueId,
      ) ?? { avg: null, n: 0 }
    );
  },

  /** creatorId: người tạo (lưu vào owner_id để tương thích ngược) */
  create: (orgId: number, creatorId: number, v: VenueInput): number =>
    execute(
      `INSERT INTO venues(organization_id, owner_id, name, address, district, lat, lng, description, amenities,
        open_hour, close_hour, peak_start, peak_end, phone, bank_info, auto_confirm, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending')`,
      orgId,
      creatorId,
      ...venueValues(v),
    ).lastId,

  update(id: number, v: VenueInput): void {
    execute(
      `UPDATE venues SET name=?, address=?, district=?, lat=?, lng=?, description=?, amenities=?, open_hour=?,
        close_hour=?, peak_start=?, peak_end=?, phone=?, bank_info=?, auto_confirm=? WHERE id = ?`,
      ...venueValues(v),
      id,
    );
  },

  setStatus(id: number, status: VenueStatus): void {
    execute('UPDATE venues SET status = ? WHERE id = ?', status, id);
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
  findById: (id: number): Court | undefined => queryOne<Court>('SELECT * FROM courts WHERE id = ?', id),

  listActive: (): Court[] => queryAll<Court>('SELECT * FROM courts WHERE active = 1'),

  listByVenue: (venueId: number, onlyActive = false): Court[] =>
    queryAll<Court>(
      `SELECT * FROM courts WHERE venue_id = ? ${onlyActive ? 'AND active = 1' : ''} ORDER BY active DESC, sport, name`,
      venueId,
    ),

  create: (venueId: number, c: Omit<Court, 'id' | 'venue_id'>): number =>
    execute(
      'INSERT INTO courts(venue_id, name, sport, surface, price, peak_price, weekend_price, active) VALUES (?,?,?,?,?,?,?,?)',
      venueId,
      c.name,
      c.sport,
      c.surface,
      c.price,
      c.peak_price,
      c.weekend_price,
      c.active,
    ).lastId,

  update(id: number, c: Omit<Court, 'id' | 'venue_id'>): void {
    execute(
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
