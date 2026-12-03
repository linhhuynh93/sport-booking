import type { VenueDetail } from '@sango/shared';
import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDateLabel, timeAgo } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { SportTag } from '@/shared/ui/Sport';
import { Stars } from '@/shared/ui/Stars';

/** Giới thiệu, bảng giá, kèo đang mở và đánh giá của cụm sân */
export function VenueInfo({ detail }: { detail: VenueDetail }) {
  const { sport, today } = useMeta();
  const { venue, courts, reviews, matches } = detail;

  return (
    <>
      <div className="card">
        <h3>Giới thiệu</h3>
        <p className="muted">{venue.description || 'Chưa có mô tả.'}</p>
        <div>
          {venue.amenities.map((a) => (
            <span key={a} className="amenity">
              <Check size={13} /> {a}
            </span>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Bảng giá (mỗi giờ)</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Sân</th>
                <th>Môn</th>
                <th className="right">Giờ thường</th>
                <th className="right">
                  Cao điểm ({venue.peak_start}h–{venue.peak_end}h)
                </th>
                <th className="right">Cuối tuần</th>
              </tr>
            </thead>
            <tbody>
              {courts.map((c) => (
                <tr key={c.id}>
                  <td>
                    <b>{c.name}</b>
                    {c.surface && <div className="tiny faint">{c.surface}</div>}
                  </td>
                  <td>
                    <SportTag sport={c.sport} />
                  </td>
                  <td className="right num">{formatMoney(c.price)}</td>
                  <td className="right num">{formatMoney(c.peak_price || c.price)}</td>
                  <td className="right num">{formatMoney(c.weekend_price || c.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {matches.length > 0 && (
        <div className="card">
          <div className="card-title">
            <h3>Kèo đang tìm người ở sân này</h3>
            <Link to="/matches" className="icon-text">
              Xem kèo <ArrowRight size={15} />
            </Link>
          </div>
          {matches.map((m) => (
            <div key={m.id} className="small" style={{ marginBottom: 6 }}>
              {sport(m.sport).short} · {m.court_name} · {formatDateLabel(m.date, today)} {m.start_hour}h–
              {m.end_hour}h · {m.type === 'opponent' ? 'tìm đội đối' : `cần ${m.slots_needed} người`} · trình{' '}
              {m.level}
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h3>
          Đánh giá {venue.rating && <Stars value={venue.rating} />}{' '}
          <span className="faint small">
            {venue.rating ?? '–'} ({venue.review_count})
          </span>
        </h3>
        {reviews.length === 0 && <p className="faint">Chưa có đánh giá nào.</p>}
        {reviews.map((r) => (
          <div key={r.id} style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
            <div className="row between">
              <b>{r.user_name}</b>
              <span className="tiny faint">{timeAgo(r.created_at)}</span>
            </div>
            <Stars value={r.rating} />
            {r.comment && <div>{r.comment}</div>}
            {r.reply && (
              <div
                className="small muted"
                style={{ marginTop: 4, paddingLeft: 10, borderLeft: '3px solid var(--line)' }}
              >
                <b>Chủ sân:</b> {r.reply}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
