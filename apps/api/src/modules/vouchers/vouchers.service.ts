import type { Voucher } from '@sango/shared';
import { badRequest } from '../../lib/errors.js';
import { formatMoney } from '../../lib/format.js';
import { todayVN } from '../../lib/time.js';
import { parse, z } from '../../lib/validation.js';
import { vouchersRepository } from './vouchers.repository.js';

export const voucherInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{3,30}$/, 'Mã voucher 3–30 ký tự, chỉ gồm chữ và số'),
    description: z.string().trim().max(200).default(''),
    type: z.enum(['percent', 'fixed']),
    value: z.coerce.number().int().positive('Giá trị giảm phải lớn hơn 0'),
    max_discount: z.coerce.number().int().min(0).default(0),
    min_order: z.coerce.number().int().min(0).default(0),
    uses_left: z.coerce.number().int().min(0).default(100),
    valid_to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .default(null),
  })
  .refine((v) => v.type === 'fixed' || v.value <= 100, {
    error: 'Phần trăm giảm tối đa 100',
    path: ['value'],
  });

export const vouchersService = {
  /** Kiểm tra mã và tính số tiền giảm cho đơn */
  async apply(
    code: string,
    venueId: number,
    subtotal: number,
  ): Promise<{ voucher: Voucher; discount: number }> {
    const voucher = await vouchersRepository.findActiveByCode(code.trim());
    if (!voucher) return badRequest('Mã giảm giá không tồn tại');
    if (voucher.venue_id && voucher.venue_id !== venueId) badRequest('Mã giảm giá không áp dụng cho sân này');
    if (voucher.uses_left <= 0) badRequest('Mã giảm giá đã hết lượt');
    if (voucher.valid_to && voucher.valid_to < todayVN()) badRequest('Mã giảm giá đã hết hạn');
    if (subtotal < voucher.min_order)
      badRequest(`Đơn tối thiểu ${formatMoney(voucher.min_order)} để dùng mã này`);

    let discount = voucher.type === 'percent' ? Math.round((subtotal * voucher.value) / 100) : voucher.value;
    if (voucher.max_discount > 0) discount = Math.min(discount, voucher.max_discount);
    return { voucher, discount: Math.min(discount, subtotal) };
  },

  async create(venueId: number | null, input: unknown): Promise<void> {
    const data = parse(voucherInputSchema, input);
    if (await vouchersRepository.codeExists(data.code)) badRequest('Mã đã tồn tại');
    await vouchersRepository.create(venueId, data);
  },
};
