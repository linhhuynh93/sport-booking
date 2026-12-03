import type { Ad } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { Eye, Megaphone, MousePointerClick, Plus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDate } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { StatCard } from '@/shared/ui/Charts';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { adminApi, adminKeys } from '../api';
import { AdFormModal } from '../components/AdFormModal';

const PLACEMENT_SHORT: Record<Ad['placement'], string> = {
  home: 'Trang chủ',
  booking_success: 'Đặt sân xong',
};

const ctr = (a: Pick<Ad, 'clicks' | 'impressions'>): string =>
  a.impressions ? `${((a.clicks / a.impressions) * 100).toFixed(1)}%` : '—';

function runState(ad: Ad, today: string): { tone: 'green' | 'orange' | 'gray'; label: string } {
  if (!ad.active) return { tone: 'gray', label: 'Tạm tắt' };
  if (ad.starts_on > today) return { tone: 'orange', label: 'Sắp chạy' };
  if (ad.ends_on < today) return { tone: 'gray', label: 'Đã kết thúc' };
  return { tone: 'green', label: 'Đang chạy' };
}

export function AdsPage() {
  const { today, sport } = useMeta();
  const [editing, setEditing] = useState<Ad | 'new' | null>(null);
  const { data = [], isLoading } = useQuery({ queryKey: adminKeys.ads, queryFn: adminApi.ads });
  const running = data.filter((a) => runState(a, today).label === 'Đang chạy');
  const total = data.reduce(
    (s, a) => ({
      impressions: s.impressions + a.impressions,
      clicks: s.clicks + a.clicks,
      price: s.price + a.price,
    }),
    { impressions: 0, clicks: 0, price: 0 },
  );

  return (
    <>
      <PageHeader
        title="Banner nhãn hàng"
        sub="Bán vị trí quảng cáo cho nhãn hàng thể thao, đồ uống, bảo hiểm…"
      >
        <Button
          onClick={() => {
            setEditing('new');
          }}
        >
          <Plus size={17} /> Banner mới
        </Button>
      </PageHeader>

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <StatCard
          icon={Megaphone}
          label="Đang chạy"
          value={String(running.length)}
          sub={`${String(data.length)} hợp đồng`}
        />
        <StatCard
          icon={Wallet}
          label="Giá trị hợp đồng"
          value={formatMoney(total.price)}
          sub="Tổng các banner"
        />
        <StatCard icon={Eye} label="Lượt hiển thị" value={total.impressions.toLocaleString('vi-VN')} />
        <StatCard
          icon={MousePointerClick}
          label="Lượt bấm"
          value={total.clicks.toLocaleString('vi-VN')}
          sub={`CTR ${ctr(total)}`}
        />
      </div>

      <div className="card table-card">
        {isLoading && <Loading />}
        {!isLoading && data.length === 0 && <EmptyState icon={Megaphone} text="Chưa có banner nào" />}
        {data.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Nhãn hàng</th>
                  <th>Vị trí</th>
                  <th>Thời gian</th>
                  <th className="right">Giá</th>
                  <th className="right">Hiển thị</th>
                  <th className="right">Bấm · CTR</th>
                  <th className="right">CPM</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((a) => {
                  const state = runState(a, today);
                  return (
                    <tr key={a.id}>
                      <td style={{ minWidth: 220 }}>
                        <b>{a.advertiser}</b>
                        <div className="small muted">{a.title}</div>
                      </td>
                      <td className="small nowrap">
                        {PLACEMENT_SHORT[a.placement]}
                        {a.sport && <div className="faint">Môn: {sport(a.sport).short}</div>}
                      </td>
                      <td className="nowrap small">
                        {formatDate(a.starts_on)} – {formatDate(a.ends_on)}
                      </td>
                      <td className="right num nowrap">{formatMoney(a.price)}</td>
                      <td className="right num">{a.impressions.toLocaleString('vi-VN')}</td>
                      <td className="right num nowrap">
                        {a.clicks.toLocaleString('vi-VN')} · {ctr(a)}
                      </td>
                      <td className="right num nowrap" title="Giá trên 1.000 lượt hiển thị">
                        {a.impressions ? formatMoney(Math.round((a.price / a.impressions) * 1000)) : '—'}
                      </td>
                      <td>
                        <Badge tone={state.tone}>{state.label}</Badge>
                      </td>
                      <td className="right">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setEditing(a);
                          }}
                        >
                          Sửa
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="small faint" style={{ marginTop: 12 }}>
        Banner không hiện trên website riêng của tổ chức. Gửi CTR và lượt hiển thị cho nhãn hàng khi gia hạn
        hợp đồng.
      </p>

      {editing && (
        <AdFormModal
          ad={editing === 'new' ? undefined : editing}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
    </>
  );
}
