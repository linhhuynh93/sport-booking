/** Logic chọn khung giờ liên tiếp trên lưới (tách khỏi UI để dễ đọc & test) */

export interface SlotSelection {
  courtId: number;
  start: number;
  end: number;
}

/**
 * Bấm vào ô giờ `hour` của sân `courtId`:
 *  - khác sân / chưa chọn → chọn 1 giờ
 *  - bấm ngay sau/trước vùng đang chọn → nới rộng
 *  - bấm vào vùng đang chọn → bỏ chọn (nếu chỉ 1 giờ) hoặc thu về 1 giờ
 *  - bấm ô xa → chọn lại từ đầu
 */
export function nextSelection(
  current: SlotSelection | null,
  courtId: number,
  hour: number,
): SlotSelection | null {
  const single = { courtId, start: hour, end: hour + 1 };
  if (current?.courtId !== courtId) return single;
  if (hour === current.end) return { ...current, end: hour + 1 };
  if (hour === current.start - 1) return { ...current, start: hour };
  const inside = hour >= current.start && hour < current.end;
  if (inside) return current.end - current.start === 1 ? null : single;
  return single;
}

export const isSelected = (sel: SlotSelection | null, courtId: number, hour: number): boolean =>
  sel?.courtId === courtId && hour >= sel.start && hour < sel.end;
