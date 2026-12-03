import type { Court, Venue } from '@sango/shared';
import { isWeekend } from '../../lib/time.js';

type PricingVenue = Pick<Venue, 'peak_start' | 'peak_end'>;

/** Giá 1 giờ, ưu tiên: giá cuối tuần > giá cao điểm > giá thường */
export function hourPrice(court: Court, venue: PricingVenue, date: string, hour: number): number {
  if (isWeekend(date) && court.weekend_price > 0) return court.weekend_price;
  const isPeak = hour >= venue.peak_start && hour < venue.peak_end;
  if (isPeak && court.peak_price > 0) return court.peak_price;
  return court.price;
}

/** Tổng tiền cho khoảng giờ [start, end) */
export function calcSubtotal(
  court: Court,
  venue: PricingVenue,
  date: string,
  start: number,
  end: number,
): number {
  let sum = 0;
  for (let h = start; h < end; h++) sum += hourPrice(court, venue, date, h);
  return sum;
}

export const commissionOf = (total: number, ratePercent: number): number =>
  Math.round((total * ratePercent) / 100);
