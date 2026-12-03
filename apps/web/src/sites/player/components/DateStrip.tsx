import { addDays, dowShort, formatDayMonth, range } from '@/shared/lib/date';
import { cn } from '@/shared/lib/format';

interface DateStripProps {
  today: string;
  days: number;
  value: string;
  onChange: (date: string) => void;
}

export function DateStrip({ today, days, value, onChange }: DateStripProps) {
  return (
    <div className="date-strip">
      {range(0, days).map((i) => {
        const date = addDays(today, i);
        return (
          <button
            key={date}
            type="button"
            className={cn('date-pill', date === value && 'on')}
            onClick={() => {
              onChange(date);
            }}
          >
            <small>{i === 0 ? 'Nay' : dowShort(date)}</small>
            <b>{date.slice(8)}</b>
            <small>{formatDayMonth(date).slice(3)}</small>
          </button>
        );
      })}
    </div>
  );
}
