import type { MatchView } from '@sango/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDateLabel } from '@/shared/lib/date';
import { formatHourRange, formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';

export function MatchCard({ match: m, children }: { match: MatchView; children?: ReactNode }) {
  const { sport, today } = useMeta();
  return (
    <div className="card match-card">
      <div className="row between">
        <Badge tone={m.type === 'opponent' ? 'orange' : 'blue'}>
          {m.type === 'opponent' ? 'Tìm đội đối' : `Cần thêm ${String(m.slots_needed - m.accepted)} người`}
        </Badge>
        <span className="small faint">Trình {m.level}</span>
      </div>
      <h3 style={{ margin: '8px 0 4px' }}>
        {sport(m.sport).short} · {formatDateLabel(m.date, today)}
      </h3>
      <div>{formatHourRange(m.start_hour, m.end_hour)}</div>
      <div className="small muted">
        <Link to={`/venues/${String(m.venue_id)}`}>{m.venue_name}</Link> – {m.court_name}, {m.district}
      </div>
      <div className="small" style={{ marginTop: 6 }}>
        Chủ kèo: <b>{m.host_name}</b>
        {m.price_per_person > 0 && <> · {formatMoney(m.price_per_person)}/người</>}
      </div>
      {m.note && <div className="small muted">“{m.note}”</div>}
      {children && (
        <div className="row" style={{ marginTop: 10 }}>
          {children}
        </div>
      )}
    </div>
  );
}
