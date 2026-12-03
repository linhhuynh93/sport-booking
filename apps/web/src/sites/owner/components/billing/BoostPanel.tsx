import type { BillingOverview } from '@sango/shared';
import { Rocket } from 'lucide-react';
import { useState } from 'react';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDate } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Field';

interface BoostPanelProps {
  billing: BillingOverview;
  busy: boolean;
  onBuy: (boost: string, venueId: number) => void;
}

/** Đẩy cụm sân lên đầu kết quả tìm kiếm */
export function BoostPanel({ billing, busy, onBuy }: BoostPanelProps) {
  const { today } = useMeta();
  const [choice, setChoice] = useState<Record<number, string>>({});
  const firstBoost = billing.boosts[0]?.code ?? '';

  return (
    <div className="card table-card">
      <div className="card-title">
        <div>
          <h3 className="icon-text">
            <Rocket size={18} /> Đẩy sân lên top
          </h3>
          <div className="small muted">
            Sân hiện đầu kết quả tìm kiếm và trong mục nổi bật, gắn nhãn “Tài trợ”.
            {billing.plan !== 'free' && ' Đã áp dụng giảm giá theo gói của bạn.'}
          </div>
        </div>
      </div>
      <div className="table-wrap" style={{ marginTop: 12 }}>
        <table className="table">
          <thead>
            <tr>
              <th>Cụm sân</th>
              <th>Trạng thái</th>
              <th>Gói</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {billing.venues.map((v) => {
              const active = !!v.featured_until && v.featured_until >= today;
              const boost = choice[v.venue_id] ?? firstBoost;
              return (
                <tr key={v.venue_id}>
                  <td>
                    <b>{v.name}</b>
                  </td>
                  <td>
                    {active ? (
                      <span className="badge green">Nổi bật đến {formatDate(v.featured_until)}</span>
                    ) : (
                      <span className="badge plain">Chưa chạy</span>
                    )}
                  </td>
                  <td style={{ minWidth: 220 }}>
                    <Select
                      value={boost}
                      onChange={(e) => {
                        setChoice({ ...choice, [v.venue_id]: e.target.value });
                      }}
                    >
                      {billing.boosts.map((b) => (
                        <option key={b.code} value={b.code}>
                          {b.name} · {formatMoney(b.price)}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="right">
                    <Button
                      size="sm"
                      variant={active ? 'secondary' : 'accent'}
                      loading={busy}
                      onClick={() => {
                        onBuy(boost, v.venue_id);
                      }}
                    >
                      {active ? 'Gia hạn' : 'Đẩy top'}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
