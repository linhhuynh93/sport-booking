import type { BookingView } from '@sango/shared';
import { MapPin, Star, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMeta } from '@/shared/hooks/useMeta';
import { dowShort } from '@/shared/lib/date';
import { formatHourRange, formatMoney } from '@/shared/lib/format';
import { PaymentBadge, StatusBadge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';

export type BookingAction = 'cancel' | 'review' | 'match';

interface BookingItemProps {
  booking: BookingView;
  onAction: (action: BookingAction, booking: BookingView) => void;
}

export function BookingItem({ booking: b, onAction }: BookingItemProps) {
  const { now } = useMeta();
  const upcoming = b.date > now.date || (b.date === now.date && b.start_hour > now.hour);
  const active = b.status === 'pending' || b.status === 'confirmed';
  const venueLink = `/venues/${String(b.venue_id)}`;

  return (
    <div className="card booking-item">
      <div className="booking-date">
        <small>{dowShort(b.date)}</small>
        <b>{b.date.slice(8)}</b>
        <small>Th{Number(b.date.slice(5, 7))}</small>
      </div>

      <div style={{ minWidth: 0 }}>
        <div className="row" style={{ gap: 6 }}>
          <StatusBadge status={b.status} />
          <PaymentBadge status={b.payment_status} />
          <span className="tiny faint">#{b.code}</span>
        </div>
        <div style={{ marginTop: 4 }}>
          <Link to={venueLink}>
            <b>{b.venue_name}</b>
          </Link>
        </div>
        <div className="small">
          {b.court_name} · {formatHourRange(b.start_hour, b.end_hour)} ·{' '}
          <b className="price">{formatMoney(b.total + b.service_fee)}</b>
          {b.refund_amount > 0 && <span className="faint"> · hoàn {formatMoney(b.refund_amount)}</span>}
        </div>
        <div className="tiny faint icon-text">
          <MapPin size={12} /> {b.address}
        </div>
      </div>

      <div className="actions row" style={{ gap: 6, justifyContent: 'flex-end' }}>
        {b.status === 'confirmed' && upcoming && !b.match_id && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              onAction('match', b);
            }}
          >
            <Users size={15} /> Tìm người
          </Button>
        )}
        {b.match_id && (
          <Link to="/matches?tab=mine" className="btn secondary sm">
            Xem kèo
          </Link>
        )}
        {active && upcoming && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              onAction('cancel', b);
            }}
          >
            Huỷ
          </Button>
        )}
        {b.status === 'completed' && !b.review_id && (
          <Button
            size="sm"
            onClick={() => {
              onAction('review', b);
            }}
          >
            <Star size={15} /> Đánh giá
          </Button>
        )}
        {(b.status === 'completed' || b.status === 'cancelled') && (
          <Link to={venueLink} className="btn ghost sm">
            Đặt lại
          </Link>
        )}
      </div>
    </div>
  );
}
