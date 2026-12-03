import type { Voucher, VoucherInput } from '@sango/shared';
import { execute, exists, queryAll, queryOne, sqlIdList } from '../../db/connection.js';

export const vouchersRepository = {
  findActiveByCode: async (code: string): Promise<Voucher | undefined> =>
    await queryOne<Voucher>('SELECT * FROM vouchers WHERE code = ? COLLATE NOCASE AND active = 1', code),

  findById: async (id: number): Promise<Voucher | undefined> =>
    await queryOne<Voucher>('SELECT * FROM vouchers WHERE id = ?', id),

  codeExists: async (code: string): Promise<boolean> =>
    await exists('SELECT 1 FROM vouchers WHERE code = ? COLLATE NOCASE', code),

  /** Voucher còn dùng được cho 1 cụm sân (gồm voucher toàn sàn) */
  availableFor: async (venueId: number, today: string): Promise<Pick<Voucher, 'code' | 'description'>[]> =>
    await queryAll(
      `SELECT code, description FROM vouchers WHERE active = 1 AND uses_left > 0
       AND (valid_to IS NULL OR valid_to >= ?) AND (venue_id IS NULL OR venue_id = ?)`,
      today,
      venueId,
    ),

  listByVenues: async (venueIds: number[]): Promise<Voucher[]> =>
    venueIds.length
      ? await queryAll<Voucher>(
          `SELECT vo.*, v.name AS venue_name FROM vouchers vo JOIN venues v ON v.id = vo.venue_id
           WHERE vo.venue_id IN (${sqlIdList(venueIds)}) ORDER BY vo.id DESC`,
        )
      : [],

  listAll: async (): Promise<Voucher[]> =>
    await queryAll<Voucher>(
      `SELECT vo.*, v.name AS venue_name FROM vouchers vo LEFT JOIN venues v ON v.id = vo.venue_id
       ORDER BY vo.venue_id IS NOT NULL, vo.id DESC`,
    ),

  async create(venueId: number | null, v: VoucherInput): Promise<void> {
    await execute(
      `INSERT INTO vouchers(venue_id, code, description, type, value, max_discount, min_order, uses_left, valid_to)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      venueId,
      v.code,
      v.description,
      v.type,
      v.value,
      v.max_discount,
      v.min_order,
      v.uses_left,
      v.valid_to,
    );
  },

  async setActive(id: number, active: boolean): Promise<void> {
    await execute('UPDATE vouchers SET active = ? WHERE id = ?', active ? 1 : 0, id);
  },

  async consume(id: number): Promise<void> {
    await execute('UPDATE vouchers SET uses_left = uses_left - 1 WHERE id = ?', id);
  },
};
