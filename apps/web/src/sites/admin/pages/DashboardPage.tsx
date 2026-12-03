import { ArrowRight, Warehouse } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDayMonth } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { BarChart, HBarList, StatCard } from '@/shared/ui/Charts';
import { Loading } from '@/shared/ui/Spinner';
import { adminApi, adminKeys } from '../api';

export function DashboardPage() {
  const { sport } = useMeta();
  const { data, isLoading } = useQuery({
    queryKey: adminKeys.stats,
    queryFn: adminApi.stats,
    refetchInterval: 60_000,
  });
  if (isLoading || !data) return <Loading />;

  return (
    <>
      <PageHeader title="Tổng quan nền tảng" />
      {(data.venues.pending ?? 0) > 0 && (
        <Link to="/venues?status=pending" className="card alert-card">
          <Warehouse size={18} />{' '}
          <span className="grow">
            Có <b>{data.venues.pending}</b> cụm sân đang chờ duyệt
          </span>{' '}
          <ArrowRight size={16} />
        </Link>
      )}
      <div className="grid grid-4">
        <StatCard
          label="GMV hôm nay"
          value={formatMoney(data.today.gmv)}
          sub={`${String(data.today.n)} đơn · hoa hồng ${formatMoney(data.today.commission)}`}
        />
        <StatCard
          label="GMV tháng"
          value={formatMoney(data.month.gmv)}
          sub={`${String(data.month.n)} đơn online`}
        />
        <StatCard label="Hoa hồng tháng" value={formatMoney(data.month.commission)} />
        <StatCard
          label="Người dùng"
          value={String((data.users.player ?? 0) + (data.users.owner ?? 0))}
          sub={`${String(data.users.player ?? 0)} người chơi · ${String(data.users.owner ?? 0)} chủ sân · +${String(data.new_users)} tháng này`}
        />
      </div>
      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>GMV & hoa hồng 14 ngày</h3>
          <BarChart
            data={data.days.map((d) => ({
              label: formatDayMonth(d.date),
              gmv: d.gmv,
              commission: d.commission,
            }))}
            series={[
              { key: 'gmv', label: 'GMV', color: '#9cc5bc' },
              { key: 'commission', label: 'Hoa hồng', color: 'var(--teal)' },
            ]}
          />
        </div>
        <div className="card">
          <h3>Theo môn thể thao (tháng)</h3>
          <HBarList
            rows={data.by_sport.map((s) => ({
              label: sport(s.sport).name,
              value: s.gmv,
            }))}
          />
          <div className="small muted" style={{ marginTop: 12 }}>
            Tỉ lệ huỷ tháng: <b>{data.cancel_rate ?? 0}%</b> · Cụm sân hoạt động:{' '}
            <b>{data.venues.active ?? 0}</b>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Top cụm sân (tháng)</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Cụm sân</th>
                <th className="right">Đơn</th>
                <th className="right">GMV</th>
                <th className="right">Hoa hồng</th>
              </tr>
            </thead>
            <tbody>
              {data.top_venues.map((v) => (
                <tr key={v.id}>
                  <td>
                    <b>{v.name}</b>
                    <div className="tiny faint">{v.district}</div>
                  </td>
                  <td className="right num">{v.bookings}</td>
                  <td className="right num">{formatMoney(v.gmv)}</td>
                  <td className="right num">{formatMoney(v.commission)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
