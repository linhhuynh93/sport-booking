import { ArrowRight, Hourglass, Warehouse } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDateLabel, formatDayMonth } from '@/shared/lib/date';
import { formatHourRange, formatMoney, SOURCE_LABEL } from '@/shared/lib/format';
import { StatusBadge } from '@/shared/ui/Badges';
import { BarChart, HBarList, StatCard } from '@/shared/ui/Charts';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { ownerApi, ownerKeys } from '../api';
import { UpgradeHint } from '../components/UpgradeHint';
import { useOwnerVenues } from '../components/useOwnerVenues';
import { VenueSelect } from '../components/VenueSelect';

const percentChange = (now: number, prev: number): string => {
  if (!prev) return '';
  const diff = Math.round(((now - prev) / prev) * 100);
  return `${diff >= 0 ? '▲' : '▼'} ${String(Math.abs(diff))}% so với tháng trước`;
};

export function DashboardPage() {
  const { today, settings } = useMeta();
  const { venues, venueId, setVenueId } = useOwnerVenues();
  const org = useQuery({ queryKey: ownerKeys.org, queryFn: ownerApi.org });
  const { data, isLoading } = useQuery({
    queryKey: ownerKeys.stats(venueId),
    queryFn: () => ownerApi.stats(venueId),
    refetchInterval: 60_000,
  });

  if (isLoading || !data) return <Loading />;
  if (!venues.length)
    return (
      <EmptyState icon={Warehouse} text="Chào mừng! Hãy tạo cụm sân đầu tiên để bắt đầu nhận khách.">
        <Link to="/venues" className="btn">
          Tạo cụm sân
        </Link>
      </EmptyState>
    );

  const maxHour = Math.max(...data.hours, 1);

  return (
    <>
      <PageHeader title="Tổng quan">
        <VenueSelect venues={venues} value={venueId} onChange={setVenueId} allowAll />
      </PageHeader>

      {data.pending > 0 && (
        <Link to="/bookings" className="card alert-card">
          <Hourglass size={18} />{' '}
          <span className="grow">
            Có <b>{data.pending}</b> đơn đang chờ bạn xác nhận
          </span>{' '}
          <ArrowRight size={16} />
        </Link>
      )}

      {org.data?.plan === 'free' && data.month.commission > 0 && (
        <UpgradeHint cta="Xem gói Pro">
          Tháng này bạn trả <b>{formatMoney(data.month.commission)}</b> hoa hồng. Với gói Pro (hoa hồng 7%)
          bạn tiết kiệm khoảng{' '}
          <b>
            {formatMoney(
              Math.round(
                (data.month.commission * Math.max(settings.commission_rate - 7, 0)) /
                  settings.commission_rate,
              ),
            )}
          </b>{' '}
          và có website đặt sân riêng.
        </UpgradeHint>
      )}

      <div className="grid grid-4">
        <StatCard
          label="Doanh thu hôm nay"
          value={formatMoney(data.today.revenue)}
          sub={`${String(data.today.bookings)} đơn · lấp đầy ${String(data.today.occupancy)}%`}
        />
        <StatCard
          label="Doanh thu tháng"
          value={formatMoney(data.month.revenue)}
          sub={percentChange(data.month.revenue, data.prev_month.revenue)}
        />
        <StatCard
          label="Thực nhận (sau phí)"
          value={formatMoney(data.month.net)}
          sub={`Phí nền tảng ${formatMoney(data.month.commission)}`}
        />
        <StatCard
          label="Đơn trong tháng"
          value={String(data.month.bookings)}
          sub={`${String(data.month.cancelled)} huỷ · ${String(data.month.no_show)} không đến`}
        />
      </div>

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>Doanh thu 14 ngày</h3>
          <BarChart
            data={data.days.map((d) => ({
              label: formatDayMonth(d.date),
              online: d.online,
              walkin: d.walkin,
            }))}
            series={[
              { key: 'online', label: 'Online', color: 'var(--teal)' },
              { key: 'walkin', label: 'Vãng lai', color: '#b5e06a' },
            ]}
          />
        </div>
        <div className="card">
          <h3>Doanh thu theo sân (tháng)</h3>
          <HBarList
            rows={data.by_court.map((c) => ({
              label: `${c.name}${venueId ? '' : ` · ${c.venue_name}`}`,
              value: c.revenue,
            }))}
          />
        </div>
      </div>

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="card-title">
            <h3>Lịch sắp tới</h3>
            <Link to="/schedule" className="icon-text">
              Xem lịch <ArrowRight size={15} />
            </Link>
          </div>
          {data.upcoming.length === 0 && <p className="faint">Không có lịch nào sắp tới.</p>}
          {data.upcoming.map((b) => (
            <div key={b.id} className="row between list-row">
              <div>
                <b>{b.customer_name}</b> · {b.court_name}
                <div className="small muted">
                  {formatDateLabel(b.date, today)} · {formatHourRange(b.start_hour, b.end_hour)}
                </div>
              </div>
              <StatusBadge status={b.status} />
            </div>
          ))}
        </div>
        <div className="card">
          <h3>Giờ đông khách (30 ngày)</h3>
          <div className="heat-row">
            {data.hours.map((n, h) =>
              n > 0 || (h >= 5 && h < 23) ? (
                <div key={h} className="heat-cell" title={`${String(h)}h: ${String(n)} lượt`}>
                  <span style={{ opacity: 0.15 + (0.85 * n) / maxHour }} />
                  <small>{h}</small>
                </div>
              ) : null,
            )}
          </div>
          <h3 style={{ marginTop: 18 }}>Nguồn khách (tháng)</h3>
          {data.sources.map((s) => (
            <div key={s.source} className="row between small list-row">
              <span>{SOURCE_LABEL[s.source]}</span>
              <span>
                {s.n} đơn · <b>{formatMoney(s.revenue)}</b>
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
