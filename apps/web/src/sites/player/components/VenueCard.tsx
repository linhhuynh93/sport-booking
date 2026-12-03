import type { VenueCard as VenueCardData } from '@sango/shared';
import { ArrowRight, MapPin, Navigation } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMoney } from '@/shared/lib/format';
import { CourtArt, SportTag } from '@/shared/ui/Sport';
import { Stars } from '@/shared/ui/Stars';
import { FavoriteButton } from './FavoriteButton';

export function VenueCard({ venue, date }: { venue: VenueCardData; date?: string }) {
  const href = date ? `/venues/${String(venue.id)}?date=${date}` : `/venues/${String(venue.id)}`;

  return (
    <Link to={href} className="venue-card">
      <div className="venue-cover">
        <CourtArt sport={venue.sports[0]} />
        <div className="tags">
          {venue.is_featured && <span className="sponsored">Tài trợ</span>}
          {venue.distance != null && (
            <span className="dist">
              <Navigation size={11} /> {venue.distance} km
            </span>
          )}
        </div>
        <FavoriteButton venueId={venue.id} initial={venue.is_favorite} className="fav" />
        <span className="court-count">
          <b>{venue.court_count}</b>sân
        </span>
      </div>
      <div className="venue-body">
        <h3>{venue.name}</h3>
        <div className="addr">
          <MapPin size={14} />
          <span>
            {venue.address}, {venue.district}
          </span>
        </div>
        <div className="rating-line">
          {venue.rating ? (
            <>
              <Stars value={venue.rating} size={13} /> <b>{venue.rating}</b>
              <span className="faint">({venue.review_count} đánh giá)</span>
            </>
          ) : (
            <span className="faint">Chưa có đánh giá</span>
          )}
        </div>
        <div className="row" style={{ gap: 6 }}>
          {venue.sports.map((s) => (
            <SportTag key={s} sport={s} />
          ))}
        </div>
        {venue.free_courts != null && (
          <span className="avail">
            <i /> Còn {venue.free_courts} sân trống
          </span>
        )}
        <div className="venue-meta">
          <span className="go-link">
            <span className="dot">
              <ArrowRight size={16} />
            </span>
            {venue.free_courts != null
              ? 'Chọn giờ'
              : `Mở ${String(venue.open_hour)}h – ${String(venue.close_hour)}h`}
          </span>
          <span className="price">
            {formatMoney(venue.min_price)}
            <small>/giờ</small>
          </span>
        </div>
      </div>
    </Link>
  );
}
