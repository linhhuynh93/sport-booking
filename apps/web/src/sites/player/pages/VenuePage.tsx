import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Clock,
  Flame,
  Hourglass,
  MapPin,
  Phone,
  Tag,
  UserRound,
  Warehouse,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMeta } from '@/shared/hooks/useMeta';
import { dayIndex, formatDateLabel } from '@/shared/lib/date';
import { formatHourRange } from '@/shared/lib/format';
import { OrgMark } from '@/shared/ui/OrgMark';
import { CourtArt, SportTag } from '@/shared/ui/Sport';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { ChipGroup } from '@/shared/ui/Tabs';
import { playerApi, playerKeys } from '../api';
import { AffiliateBox } from '../components/AffiliateBox';
import { BookingModal } from '../components/BookingModal';
import { DateStrip } from '../components/DateStrip';
import { FavoriteButton } from '../components/FavoriteButton';
import { useLoginPrompt } from '../components/LoginPrompt';
import { SlotGrid } from '../components/SlotGrid';
import { nextSelection, type SlotSelection } from '../components/slot-selection';
import { useSiteOrg } from '../components/SiteBrand';
import { VenueInfo } from '../components/VenueInfo';

export function VenuePage() {
  const venueId = Number(useParams().id);
  const { today, settings } = useMeta();
  const { requireLogin } = useLoginPrompt();
  const site = useSiteOrg();
  const [params, setParams] = useSearchParams();
  const date = params.get('date') ?? today;
  const [sportFilter, setSportFilter] = useState<string | null>(null);
  const [selection, setSelection] = useState<SlotSelection | null>(null);
  /** Ô giờ đang mở hộp đặt sân (giữ riêng để màn hình thành công không mất khi bỏ chọn) */
  const [booking, setBooking] = useState<{ selection: SlotSelection; courtName: string } | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: playerKeys.venue(venueId, date),
    queryFn: () => playerApi.venue(venueId, date),
    placeholderData: keepPreviousData,
  });

  if (isLoading) return <Loading />;
  if (error || !data) return <EmptyState icon={Warehouse} text="Không tìm thấy cụm sân" />;

  const { venue, courts } = data;
  const sportsHere = [...new Set(courts.map((c) => c.sport))];
  const activeSport = sportFilter ?? sportsHere[0] ?? '';
  const shownCourts = courts.filter((c) => c.sport === activeSport);
  const selectedCourt = courts.find((c) => c.id === selection?.courtId);
  const isWeekend = [0, 6].includes(dayIndex(date));

  const changeDate = (d: string): void => {
    setSelection(null);
    setParams({ date: d }, { replace: true });
  };

  return (
    <div className="container" style={{ paddingTop: 18 }}>
      <Link to="/" className="small icon-text">
        <ArrowLeft size={15} /> {site ? 'Tất cả sân' : 'Quay lại tìm sân'}
      </Link>
      <div className="venue-hero" style={{ marginTop: 10 }}>
        <CourtArt sport={sportsHere[0]} swoosh />
        <div className="hero-actions">
          <FavoriteButton venueId={venue.id} initial={venue.is_favorite} />
        </div>
        <div className="hero-inner">
          <div className="grow">
            {venue.organization && (
              <Link to={site ? '/' : `/o/${venue.organization.slug}`} className="org-badge">
                <OrgMark name={venue.organization.name} color={venue.organization.brand_color} />
                {venue.organization.name}
              </Link>
            )}
            <h1>{venue.name}</h1>
            <div className="icon-text" style={{ opacity: 0.92 }}>
              <MapPin size={15} /> {venue.address}, {venue.district}
            </div>
          </div>
        </div>
      </div>

      <div className="venue-layout" style={{ marginTop: 20 }}>
        <div className="stack">
          <div className="card">
            <h3>Chọn ngày & giờ</h3>
            <DateStrip
              today={today}
              days={Math.min(settings.max_days_ahead, 14)}
              value={date}
              onChange={changeDate}
            />
            {sportsHere.length > 1 && (
              <div style={{ marginTop: 12 }}>
                <ChipGroup
                  items={sportsHere.map((s) => ({ value: s, label: <SportTag sport={s} /> }))}
                  value={activeSport}
                  onChange={(s) => {
                    setSportFilter(s);
                    setSelection(null);
                  }}
                />
              </div>
            )}
            <p className="small muted" style={{ margin: '12px 0 8px' }}>
              Bấm ô giờ để chọn, bấm tiếp ô liền kề để chơi nhiều giờ. Ô gạch chéo là đã có người đặt, ô vàng
              nhạt là giờ cao điểm.
            </p>
            {shownCourts.length ? (
              <SlotGrid
                courts={shownCourts}
                booked={data.booked}
                openHour={venue.open_hour}
                closeHour={venue.close_hour}
                peak={[venue.peak_start, venue.peak_end]}
                date={date}
                now={data.now}
                isWeekend={isWeekend}
                selection={selection}
                onSelect={(courtId, hour) => {
                  setSelection((s) => nextSelection(s, courtId, hour));
                }}
              />
            ) : (
              <EmptyState icon={Warehouse} text="Sân chưa mở đặt online" />
            )}
          </div>
          <VenueInfo detail={data} />
        </div>
        <aside className="sticky-side stack">
          <div className="card">
            <h3>Thông tin</h3>
            <div className="info-list">
              <div>
                <Clock size={16} /> Mở cửa {venue.open_hour}:00 – {venue.close_hour}:00
              </div>
              <div>
                <Flame size={16} /> Cao điểm {venue.peak_start}h – {venue.peak_end}h
              </div>
              {venue.phone && (
                <div>
                  <Phone size={16} /> <a href={`tel:${venue.phone}`}>{venue.phone}</a>
                </div>
              )}
              <div>
                <UserRound size={16} /> Chủ sân: {venue.owner_name}
              </div>
              <div>
                {venue.auto_confirm ? (
                  <>
                    <Zap size={16} /> Xác nhận ngay khi đặt
                  </>
                ) : (
                  <>
                    <Hourglass size={16} /> Chủ sân xác nhận trong ít phút
                  </>
                )}
              </div>
              <div>
                <BadgeCheck size={16} /> Không cần đặt cọc khi trả tại sân
              </div>
            </div>
          </div>
          {data.vouchers.length > 0 && (
            <div className="card">
              <h3 className="icon-text">
                <Tag size={17} /> Mã ưu đãi
              </h3>
              {data.vouchers.map((v) => (
                <div key={v.code} className="small" style={{ marginBottom: 8 }}>
                  <span className="badge orange plain">{v.code}</span> {v.description}
                </div>
              ))}
            </div>
          )}
          {activeSport && <AffiliateBox sport={activeSport} />}
        </aside>
      </div>

      {selection && selectedCourt && (
        <div className="booking-bar">
          <div className="container row between">
            <div>
              <b>{selectedCourt.name}</b> · {formatDateLabel(date, today)} ·{' '}
              {formatHourRange(selection.start, selection.end)}
            </div>
            <div className="row">
              <Button
                variant="ghost"
                onClick={() => {
                  setSelection(null);
                }}
              >
                Bỏ chọn
              </Button>
              <Button
                size="lg"
                variant="accent"
                onClick={() => {
                  if (requireLogin()) setBooking({ selection, courtName: selectedCourt.name });
                }}
              >
                Đặt sân <ArrowRight size={18} />
              </Button>
            </div>
          </div>
        </div>
      )}

      {booking && (
        <BookingModal
          venueName={venue.name}
          courtName={booking.courtName}
          date={date}
          selection={booking.selection}
          addons={data.addons}
          onClose={() => {
            setBooking(null);
          }}
          onBooked={() => {
            setSelection(null);
          }}
        />
      )}
    </div>
  );
}
