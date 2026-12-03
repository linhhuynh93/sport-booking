import type { AdminVenue, VenueStatus } from '@sango/shared';
import { Warehouse } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { formatDate } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Badge, type Tone } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { Tabs } from '@/shared/ui/Tabs';
import { adminApi, adminKeys } from '../api';

const STATUS: Record<VenueStatus, [string, Tone]> = {
  pending: ['Chờ duyệt', 'orange'],
  active: ['Hoạt động', 'green'],
  suspended: ['Tạm ngưng', 'red'],
  rejected: ['Từ chối', 'gray'],
};
type Tab = VenueStatus | 'all';
interface Decision {
  venue: AdminVenue;
  status: 'suspended' | 'rejected';
}

export function VenuesPage() {
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('status') ?? 'all') as Tab;
  const status = tab === 'all' ? undefined : tab;
  const [decision, setDecision] = useState<Decision | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: adminKeys.venues(status),
    queryFn: () => adminApi.venues(status),
  });
  const setStatus = useApiMutation(
    ({
      id,
      status: next,
      reason,
    }: {
      id: number;
      status: Exclude<VenueStatus, 'pending'>;
      reason?: string;
    }) => adminApi.setVenueStatus(id, next, reason),
    { success: 'Đã cập nhật cụm sân', invalidate: [adminKeys.venuesAll, adminKeys.badges, adminKeys.stats] },
  );

  return (
    <>
      <PageHeader title="Duyệt & quản lý cụm sân" />
      <Tabs
        items={[
          { value: 'all', label: 'Tất cả' },
          { value: 'pending', label: 'Chờ duyệt' },
          { value: 'active', label: 'Hoạt động' },
          { value: 'suspended', label: 'Tạm ngưng' },
          { value: 'rejected', label: 'Từ chối' },
        ]}
        value={tab}
        onChange={(t) => {
          setParams(t === 'all' ? {} : { status: t });
        }}
      />
      {isLoading && <Loading />}
      {!isLoading && data.length === 0 && <EmptyState icon={Warehouse} text="Không có cụm sân nào" />}
      <div className="stack">
        {data.map((v) => {
          const [label, tone] = STATUS[v.status];
          return (
            <div key={v.id} className="card">
              <div className="row between">
                <div>
                  <h3 style={{ margin: 0 }}>
                    {v.name} <Badge tone={tone}>{label}</Badge>
                  </h3>
                  <div className="small muted">
                    {v.address}, {v.district} ·{' '}
                    {v.org_name ? (
                      <>
                        <b>{v.org_name}</b>
                      </>
                    ) : (
                      <>
                        Chủ: <b>{v.owner_name}</b>
                      </>
                    )}{' '}
                    ({v.owner_phone}) · tạo {formatDate(v.created_at)}
                  </div>
                  <div className="small">
                    {v.court_count} sân:{' '}
                    {v.courts.map((c) => `${c.name} ${formatMoney(c.price)}`).join(' · ')}
                  </div>
                  <div className="small faint">
                    {v.booking_count} đơn · {v.rating ?? '–'} sao
                  </div>
                </div>
                <div className="row nowrap">
                  {v.status !== 'active' && (
                    <Button
                      size="sm"
                      onClick={() => {
                        void confirm({
                          title: v.status === 'pending' ? `Duyệt ${v.name}?` : `Mở lại ${v.name}?`,
                          message:
                            'Cụm sân sẽ hiện trên SanGo và người chơi đặt được ngay. Chủ sân nhận thông báo.',
                          confirmText: v.status === 'pending' ? 'Duyệt' : 'Mở lại',
                        }).then((ok) => {
                          if (ok) setStatus.mutate({ id: v.id, status: 'active' });
                        });
                      }}
                    >
                      {v.status === 'pending' ? 'Duyệt' : 'Mở lại'}
                    </Button>
                  )}
                  {v.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setDecision({ venue: v, status: 'rejected' });
                      }}
                    >
                      Từ chối
                    </Button>
                  )}
                  {v.status === 'active' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setDecision({ venue: v, status: 'suspended' });
                      }}
                    >
                      Tạm ngưng
                    </Button>
                  )}
                </div>
              </div>
              {v.description && (
                <p className="small muted" style={{ marginBottom: 0 }}>
                  {v.description}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {decision && (
        <ConfirmDialog
          title={
            decision.status === 'rejected'
              ? `Từ chối ${decision.venue.name}?`
              : `Tạm ngưng ${decision.venue.name}?`
          }
          message={
            decision.status === 'rejected'
              ? 'Chủ sân sẽ nhận thông báo kèm lý do để bổ sung.'
              : 'Cụm sân sẽ bị ẩn khỏi trang tìm kiếm, khách không đặt mới được.'
          }
          danger
          reasonPlaceholder="Lý do (gửi cho chủ sân)"
          onConfirm={(reason) =>
            setStatus.mutateAsync({ id: decision.venue.id, status: decision.status, reason })
          }
          onClose={() => {
            setDecision(null);
          }}
        />
      )}
    </>
  );
}
