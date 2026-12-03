import type { BookedSlot, Court, NowVN } from '@sango/shared';
import { range } from '@/shared/lib/date';
import { cn, formatMoneyShort } from '@/shared/lib/format';
import { isSelected, type SlotSelection } from './slot-selection';

interface SlotGridProps {
  courts: Court[];
  booked: BookedSlot[];
  openHour: number;
  closeHour: number;
  peak: [start: number, end: number];
  date: string;
  now: NowVN;
  isWeekend: boolean;
  selection: SlotSelection | null;
  onSelect: (courtId: number, hour: number) => void;
}

/** Lưới sân × giờ: ô gạch = đã có người đặt, ô xám = đã qua */
export function SlotGrid(props: SlotGridProps) {
  const { courts, booked, openHour, closeHour, peak, date, now, isWeekend, selection, onSelect } = props;
  const hours = range(openHour, closeHour);
  const isBooked = (courtId: number, h: number): boolean =>
    booked.some((b) => b.court_id === courtId && h >= b.start_hour && h < b.end_hour);
  const isPast = (h: number): boolean => date < now.date || (date === now.date && h <= now.hour);
  const priceOf = (c: Court, h: number): number => {
    if (isWeekend && c.weekend_price) return c.weekend_price;
    if (h >= peak[0] && h < peak[1] && c.peak_price) return c.peak_price;
    return c.price;
  };

  return (
    <div className="slot-grid">
      <table>
        <thead>
          <tr>
            <th />
            {hours.map((h) => (
              <th key={h}>{h}h</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {courts.map((court) => (
            <tr key={court.id}>
              <th className="court">{court.name}</th>
              {hours.map((h) => {
                const past = isPast(h);
                const taken = isBooked(court.id, h);
                const price = priceOf(court, h);
                return (
                  <td key={h}>
                    <button
                      type="button"
                      className={cn(
                        'slot',
                        past && 'past',
                        price > court.price && 'peak',
                        isSelected(selection, court.id, h) && 'on',
                      )}
                      disabled={past || taken}
                      title={`${court.name} ${h}:00–${h + 1}:00 · ${price.toLocaleString('vi-VN')}đ`}
                      onClick={() => {
                        onSelect(court.id, h);
                      }}
                    >
                      {formatMoneyShort(price)}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
