import { Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { formatDate } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';
import { EmptyState } from '@/shared/ui/EmptyState';
import { TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { ownerApi, ownerKeys } from '../api';
import { useOwnerVenues } from '../components/useOwnerVenues';
import { VenueSelect } from '../components/VenueSelect';

export function CustomersPage() {
  const { venues, venueId, setVenueId } = useOwnerVenues();
  const [search, setSearch] = useState('');
  const { data = [], isLoading } = useQuery({
    queryKey: ownerKeys.customers(venueId),
    queryFn: () => ownerApi.customers(venueId),
  });
  const term = search.trim().toLowerCase();
  const shown = term
    ? data.filter((c) => c.name.toLowerCase().includes(term) || c.phone.includes(term))
    : data;

  return (
    <>
      <PageHeader title="Khách hàng">
        <VenueSelect venues={venues} value={venueId} onChange={setVenueId} allowAll />
      </PageHeader>
      <div className="card">
        <TextInput
          placeholder="Tìm theo tên hoặc số điện thoại…"
          value={search}
          style={{ maxWidth: 320, marginBottom: 12 }}
          onChange={(e) => {
            setSearch(e.target.value);
          }}
        />
        {isLoading && <Loading />}
        {!isLoading && shown.length === 0 && <EmptyState icon={Users} text="Chưa có khách hàng" />}
        {shown.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Khách</th>
                  <th className="right">Số lần đặt</th>
                  <th className="right">Tổng chi</th>
                  <th>Lần gần nhất</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.phone}>
                    <td>
                      <b>{c.name}</b> {c.user_id ? <Badge tone="blue">App</Badge> : null}
                      <div className="tiny faint">{c.phone}</div>
                    </td>
                    <td className="right num">{c.bookings}</td>
                    <td className="right num">{formatMoney(c.spent)}</td>
                    <td>{formatDate(c.last_date)}</td>
                    <td>
                      {c.bookings >= 5 && <Badge tone="green">Khách quen</Badge>}{' '}
                      {c.no_show > 0 && <Badge tone="red">{c.no_show} lần không đến</Badge>}{' '}
                      {c.cancelled > 0 && <Badge tone="orange">{c.cancelled} lần huỷ</Badge>}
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
