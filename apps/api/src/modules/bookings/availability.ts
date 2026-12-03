import type { Court } from '@sango/shared';
import { exists } from '../../db/connection.js';
import { badRequest } from '../../lib/errors.js';
import { addDays, nowVN } from '../../lib/time.js';
import type { VenueRow } from '../venues/venues.repository.js';

export interface Slot {
  date: string;
  start: number;
  end: number;
}

/** true nếu sân đã có đơn (chưa huỷ) giao với khoảng giờ [start, end) */
export async function hasConflict(courtId: number, { date, start, end }: Slot): Promise<boolean> {
  return await exists(
    `SELECT 1 FROM bookings WHERE court_id = ? AND date = ? AND status != 'cancelled'
     AND start_hour < ? AND end_hour > ?`,
    courtId,
    date,
    end,
    start,
  );
}

/** Kiểm tra khung giờ hợp lệ với giờ mở cửa, không ở quá khứ, sân đang hoạt động */
export function assertValidSlot(venue: VenueRow, court: Court, slot: Slot, allowPast = false): void {
  if (slot.start >= slot.end) badRequest('Giờ kết thúc phải sau giờ bắt đầu');
  if (slot.start < venue.open_hour || slot.end > venue.close_hour) {
    badRequest(`Sân mở cửa từ ${venue.open_hour}h đến ${venue.close_hour}h`);
  }
  if (!allowPast) {
    const now = nowVN();
    const isPast = slot.date < now.date || (slot.date === now.date && slot.start <= now.hour);
    if (isPast) badRequest('Không thể đặt khung giờ đã qua');
  }
  if (!court.active) badRequest('Sân này đang tạm ngưng');
}

/** Các ngày của lịch cố định hàng tuần */
export function weeklyDates(firstDate: string, weeks: number): string[] {
  return Array.from({ length: weeks }, (_, i) => addDays(firstDate, 7 * i));
}

/** Ném lỗi nếu bất kỳ buổi nào bị trùng lịch */
export async function assertNoConflicts(
  courtId: number,
  dates: string[],
  start: number,
  end: number,
): Promise<void> {
  const clashes: string[] = [];
  for (const date of dates) if (await hasConflict(courtId, { date, start, end })) clashes.push(date);
  if (clashes.length)
    badRequest(`Khung giờ đã có người đặt vào ngày: ${clashes.join(', ')}. Vui lòng chọn giờ khác.`);
}
