/** Schema zod dùng lại nhiều nơi + hàm parse ném lỗi 400 thân thiện */
import { z } from 'zod';
import { badRequest } from './errors.js';

export const PHONE_RE = /^0\d{9}$/;

export const idSchema = z.coerce.number().int().positive();
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày không hợp lệ');
export const monthSchema = z.string().regex(/^\d{4}-\d{2}$/, 'Tháng không hợp lệ');
export const hourSchema = z.coerce.number().int().min(0).max(24);
export const phoneSchema = z
  .string()
  .trim()
  .regex(PHONE_RE, 'Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0)');
export const moneySchema = z.coerce.number().int().min(0);

/** Chuỗi tuỳ chọn: trim + giới hạn độ dài, mặc định '' */
export const textSchema = (max: number) => z.string().trim().max(max).default('');

/** Query string rỗng ('') được xem như không truyền */
export const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

/** Parse dữ liệu, sai thì ném 400 với thông báo đầu tiên */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const field = issue?.path.join('.');
  return badRequest(issue ? `${issue.message}${field ? ` (${field})` : ''}` : 'Dữ liệu không hợp lệ');
}

export { z };
