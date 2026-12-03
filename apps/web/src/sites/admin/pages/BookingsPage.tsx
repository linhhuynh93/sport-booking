import { ClipboardList } from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDate } from '@/shared/lib/date';
import { formatHourRange, formatMoney } from '@/shared/lib/format';
import { PaymentBadge, SourceBadge, StatusBadge } from '@/shared/ui/Badges';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Select, TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { adminApi, adminKeys, type AdminBookingFilter } from '../api';

export function BookingsPage() {
  const { statuses } = useMeta();
  const [filter, setFilter] = useState<AdminBookingFilter>({});
  const { data = [], isLoading } = useQuery({
    queryKey: adminKeys.bookings(filter),
    queryFn: () => adminApi.bookings(filter),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="Tất cả đơn đặt" />
      <div className="card">
        <div className="row" style={{ marginBottom: 12 }}>
          <Select
            value={filter.status ?? ''}
            style={{ width: 'auto' }}
            onChange={(e) => {
              setFilter({ ...filter, status: e.target.value || undefined });
            }}
          >
            <option value="">Mọi trạng thái</option>
            {Object.entries(statuses).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
          <Select
            value={filter.source ?? ''}
            style={{ width: 'auto' }}
            onChange={(e) => {
              setFilter({ ...filter, source: e.target.value || undefined });
            }}
          >
            <option value="">Mọi nguồn</option>
            <option value="online">Online</option>
            <option value="walkin">Vãng lai</option>
            <option value="block">Khoá sân</option>
          </Select>
          <TextInput
            placeholder="Mã đơn, khách, cụm sân…"
            style={{ width: 240 }}
            value={filter.q ?? ''}
            onChange={(e) => {
              setFilter({ ...filter, q: e.target.value || undefined });
            }}
          />
        </div>
        {isLoading && <Loading />}
        {!isLoading && data.length === 0 && <EmptyState icon={ClipboardList} text="Không có đơn nào" />}
        {data.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Khách</th>
                  <th>Cụm sân</th>
                  <th>Thời gian</th>
                  <th className="right">Tổng</th>
                  <th className="right">Hoa hồng</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {data.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <b>{b.code}</b>
                      <div>
                        <SourceBadge source={b.source} />
                      </div>
                    </td>
                    <td>
                      {b.customer_name || '—'}
                      <div className="tiny faint">{b.customer_phone}</div>
                    </td>
                    <td>
                      {b.venue_name}
                      <div className="tiny faint">{b.court_name}</div>
                    </td>
                    <td className="nowrap">
                      {formatDate(b.date)}
                      <div className="tiny faint">{formatHourRange(b.start_hour, b.end_hour)}</div>
                    </td>
                    <td className="right num">
                      {formatMoney(b.total)}
                      <div>
                        <PaymentBadge status={b.payment_status} />
                      </div>
                    </td>
                    <td className="right num">{b.commission ? formatMoney(b.commission) : '—'}</td>
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
