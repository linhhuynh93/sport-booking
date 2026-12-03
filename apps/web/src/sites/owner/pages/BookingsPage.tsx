import type { BookingView } from '@sango/shared';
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
import { ownerApi, ownerKeys, type OwnerBookingFilter } from '../api';
import { BookingActions } from '../components/BookingActions';
import { BookingDetailModal } from '../components/BookingDetailModal';
import { useOwnerVenues } from '../components/useOwnerVenues';
import { VenueSelect } from '../components/VenueSelect';

export function BookingsPage() {
  const { statuses } = useMeta();
  const { venues, venueId, setVenueId } = useOwnerVenues();
  const [filter, setFilter] = useState<OwnerBookingFilter>({ status: 'pending' });
  const [detail, setDetail] = useState<BookingView | null>(null);
  const query = { ...filter, venue_id: venueId };
  const { data = [], isLoading } = useQuery({
    queryKey: ownerKeys.bookings(query),
    queryFn: () => ownerApi.bookings(query),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="Đơn đặt sân">
        <VenueSelect venues={venues} value={venueId} onChange={setVenueId} allowAll />
      </PageHeader>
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
            type="date"
            style={{ width: 'auto' }}
            value={filter.from ?? ''}
            onChange={(e) => {
              setFilter({ ...filter, from: e.target.value || undefined });
            }}
          />
          <TextInput
            type="date"
            style={{ width: 'auto' }}
            value={filter.to ?? ''}
            onChange={(e) => {
              setFilter({ ...filter, to: e.target.value || undefined });
            }}
          />
          <TextInput
            placeholder="Mã đơn, tên, SĐT…"
            style={{ width: 200 }}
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
                  <th>Sân</th>
                  <th>Thời gian</th>
                  <th className="right">Tiền</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                          setDetail(b);
                        }}
                      >
                        {b.code}
                      </button>
                      <div>
                        <SourceBadge source={b.source} />
                      </div>
                    </td>
                    <td>
                      {b.customer_name || '—'}
                      <div className="tiny faint">{b.customer_phone}</div>
                    </td>
                    <td>
                      {b.court_name}
                      <div className="tiny faint">{b.venue_name}</div>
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
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                    <td>
                      <BookingActions booking={b} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {detail && (
        <BookingDetailModal
          booking={detail}
          onClose={() => {
            setDetail(null);
          }}
        />
      )}
    </>
  );
}
