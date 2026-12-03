import type { Voucher, VoucherInput } from '@sango/shared';
import { execute, exists, queryAll, queryOne, sqlIdList } from '../../db/connection.js';

export const vouchersRepository = {
  findActiveByCode: (code: string): Voucher | undefined =>
    queryOne<Voucher>('SELECT * FROM vouchers WHERE code = ? COLLATE NOCASE AND active = 1', code),

  findById: (id: number): Voucher | undefined => queryOne<Voucher>('SELECT * FROM vouchers WHERE id = ?', id),

  codeExists: (code: string): boolean => exists('SELECT 1 FROM vouchers WHERE code = ? COLLATE NOCASE', code),

  /** Voucher còn dùng được cho 1 cụm sân (gồm voucher toàn sàn) */
  availableFor: (venueId: number, today: string): Pick<Voucher, 'code' | 'description'>[] =>
    queryAll(
      `SELECT code, description FROM vouchers WHERE active = 1 AND uses_left > 0
       AND (valid_to IS NULL OR valid_to >= ?) AND (venue_id IS NULL OR venue_id = ?)`,
      today,
      venueId,
    ),

  listByVenues: (venueIds: number[]): Voucher[] =>
    venueIds.length
      ? queryAll<Voucher>(
          `SELECT vo.*, v.name AS venue_name FROM vouchers vo JOIN venues v ON v.id = vo.venue_id
           WHERE vo.venue_id IN (${sqlIdList(venueIds)}) ORDER BY vo.id DESC`,
        )
      : [],

  listAll: (): Voucher[] =>
    queryAll<Voucher>(
      `SELECT vo.*, v.name AS venue_name FROM vouchers vo LEFT JOIN venues v ON v.id = vo.venue_id
       ORDER BY vo.venue_id IS NOT NULL, vo.id DESC`,
    ),

  create(venueId: number | null, v: VoucherInput): void {
    execute(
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

  setActive(id: number, active: boolean): void {
    execute('UPDATE vouchers SET active = ? WHERE id = ?', active ? 1 : 0, id);
  },

  consume(id: number): void {
    execute('UPDATE vouchers SET uses_left = uses_left - 1 WHERE id = ?', id);
  },
};
