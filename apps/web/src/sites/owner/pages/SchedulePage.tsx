import type { BookingView } from '@sango/shared';
import { ChevronLeft, ChevronRight, Warehouse } from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useMeta } from '@/shared/hooks/useMeta';
import { addDays, formatDateLabel } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { ownerApi, ownerKeys } from '../api';
import { BookingDetailModal } from '../components/BookingDetailModal';
import { ScheduleGrid } from '../components/ScheduleGrid';
import { useOwnerVenues } from '../components/useOwnerVenues';
import { VenueSelect } from '../components/VenueSelect';
import { WalkinModal } from '../components/WalkinModal';

const LEGEND = [
  ['var(--info)', 'Đặt online'],
  ['var(--warn)', 'Chờ xác nhận'],
  ['var(--brand)', 'Vãng lai'],
  ['var(--ink-3)', 'Khoá sân'],
] as const;

export function SchedulePage() {
  const { today } = useMeta();
  const { venues, venueId, setVenueId, isLoading: venuesLoading } = useOwnerVenues();
  const [params, setParams] = useSearchParams();
  const date = params.get('date') ?? today;
  const activeId = venueId ?? venues[0]?.id;
  const [walkin, setWalkin] = useState<{ courtId: number; hour: number } | null>(null);
  const [detail, setDetail] = useState<BookingView | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ownerKeys.schedule(activeId ?? 0, date),
    queryFn: () => ownerApi.schedule(activeId ?? 0, date),
    enabled: activeId !== undefined,
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });

  const setDate = (d: string): void => {
    const next = new URLSearchParams(params);
    next.set('date', d);
    setParams(next, { replace: true });
  };

  if (venuesLoading) return <Loading />;
  if (!venues.length)
    return <EmptyState icon={Warehouse} text="Bạn chưa có cụm sân nào. Vào “Cụm sân” để tạo." />;

  const active = data?.bookings.filter((b) => b.source !== 'block') ?? [];
  const revenue = active.reduce((s, b) => s + b.total, 0);

  return (
    <>
      <PageHeader title="Lịch sân">
        <VenueSelect venues={venues} value={activeId} onChange={setVenueId} />
      </PageHeader>
      <div className="card">
        <div className="row between" style={{ marginBottom: 12 }}>
          <div className="row">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setDate(addDays(date, -1));
              }}
              className="icon-only"
              aria-label="Ngày trước"
            >
              <ChevronLeft size={17} />
            </Button>
            <TextInput
              type="date"
              value={date}
              style={{ width: 'auto' }}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value);
              }}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setDate(addDays(date, 1));
              }}
              className="icon-only"
              aria-label="Ngày sau"
            >
              <ChevronRight size={17} />
            </Button>
            {date !== today && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDate(today);
                }}
              >
                Hôm nay
              </Button>
            )}
            <b>{formatDateLabel(date, today)}</b>
          </div>
          <div className="small muted">
            {active.length} đơn · {formatMoney(revenue)}
          </div>
        </div>
        <div className="row small" style={{ marginBottom: 10 }}>
          {LEGEND.map(([color, label]) => (
            <span key={label} className="row nowrap" style={{ gap: 4 }}>
              <span
                style={{ width: 12, height: 12, borderRadius: 3, background: color, display: 'inline-block' }}
              />
              {label}
            </span>
          ))}
          <span className="faint">· Bấm ô trống để thêm khách vãng lai / khoá sân</span>
        </div>
        {isLoading || !data ? (
          <Loading />
        ) : (
          <ScheduleGrid
            schedule={data}
            onEmptyClick={(courtId, hour) => {
              setWalkin({ courtId, hour });
            }}
            onBookingClick={setDetail}
          />
        )}
      </div>

      {walkin && data && (
        <WalkinModal
          courts={data.courts}
          date={date}
          initial={walkin}
          closeHour={data.venue.close_hour}
          onClose={() => {
            setWalkin(null);
          }}
        />
      )}
      {detail && (
        <BookingDetailModal
          booking={detail}
          onClose={() => {
            setDetail(null);
          }}
        />
      )}
    </>
  );
}
