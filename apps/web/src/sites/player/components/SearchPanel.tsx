import type { VenueSearchQuery } from '@sango/shared';
import { CalendarDays, Clock, LayoutGrid, LocateFixed, MapPin, Search } from 'lucide-react';
import { useMeta } from '@/shared/hooks/useMeta';
import { addDays, formatDateLabel, range } from '@/shared/lib/date';
import { cn } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { CourtArt } from '@/shared/ui/Sport';

interface SearchPanelProps {
  value: VenueSearchQuery;
  onChange: (next: VenueSearchQuery) => void;
  onNearMe: () => void;
  locating: boolean;
}

/** Thanh tìm kiếm 1 dòng + dãy chọn môn có hình mặt sân */
export function SearchPanel({ value, onChange, onNearMe, locating }: SearchPanelProps) {
  const { sports, districts, today, settings } = useMeta();
  const set = (patch: Partial<VenueSearchQuery>): void => {
    onChange({ ...value, ...patch });
  };
  const dates = range(0, Math.min(settings.max_days_ahead, 14)).map((i) => addDays(today, i));

  return (
    <>
      <div className="search-bar">
        <label className="seg" style={{ margin: 0 }}>
          <Search size={18} />
          <input
            className="input"
            placeholder="Tên sân, đường, khu vực…"
            value={value.q ?? ''}
            aria-label="Tìm sân"
            onChange={(e) => {
              set({ q: e.target.value });
            }}
          />
        </label>
        <label className="seg" style={{ margin: 0 }}>
          <MapPin size={17} />
          <select
            className="input"
            aria-label="Khu vực"
            value={value.district ?? ''}
            onChange={(e) => {
              set({ district: e.target.value });
            }}
          >
            <option value="">Mọi khu vực</option>
            {districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className="seg" style={{ margin: 0 }}>
          <CalendarDays size={17} />
          <select
            className="input"
            aria-label="Ngày chơi"
            value={value.date ?? ''}
            onChange={(e) => {
              set({ date: e.target.value || undefined, hour: e.target.value ? value.hour : undefined });
            }}
          >
            <option value="">Ngày bất kỳ</option>
            {dates.map((d) => (
              <option key={d} value={d}>
                {formatDateLabel(d, today)}
              </option>
            ))}
          </select>
        </label>
        <label className="seg" style={{ margin: 0 }}>
          <Clock size={17} />
          <select
            className="input"
            aria-label="Giờ bắt đầu"
            value={value.hour ?? ''}
            disabled={!value.date}
            title={value.date ? undefined : 'Chọn ngày trước'}
            onChange={(e) => {
              set({ hour: e.target.value === '' ? undefined : Number(e.target.value) });
            }}
          >
            <option value="">Giờ bất kỳ</option>
            {range(5, 23).map((h) => (
              <option key={h} value={h}>
                {h}:00
              </option>
            ))}
          </select>
        </label>
        <Button variant="secondary" onClick={onNearMe} loading={locating}>
          <LocateFixed size={17} /> Gần tôi
        </Button>
      </div>

      <div className="sport-row" role="radiogroup" aria-label="Chọn môn">
        <button
          type="button"
          className={cn('sport-tile all', !value.sport && 'on')}
          onClick={() => {
            set({ sport: '' });
          }}
        >
          <span className="all-art">
            <LayoutGrid size={20} />
          </span>
          <span>Tất cả môn</span>
        </button>
        {Object.entries(sports).map(([key, s]) => (
          <button
            key={key}
            type="button"
            className={cn('sport-tile', value.sport === key && 'on')}
            onClick={() => {
              set({ sport: key });
            }}
          >
            <CourtArt sport={key} />
            <span>{s.short}</span>
          </button>
        ))}
      </div>
    </>
  );
}
