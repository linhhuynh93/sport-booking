import type { Court, OwnerVenue, VenueStatus } from '@sango/shared';
import { Pencil, ShoppingBag, Warehouse } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useFeature, useMeta } from '@/shared/hooks/useMeta';
import { AddonsModal } from '../components/AddonsModal';
import { formatMoney } from '@/shared/lib/format';
import { Badge, type Tone } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { Stars } from '@/shared/ui/Stars';
import { CourtFormModal } from '../components/CourtFormModal';
import { useOwnerVenues } from '../components/useOwnerVenues';
import { VenueFormModal } from '../components/VenueFormModal';
import { useOrg } from '../org/OrgProvider';

const VENUE_STATUS: Record<VenueStatus, [string, Tone]> = {
  pending: ['Chờ duyệt', 'orange'],
  active: ['Đang hoạt động', 'green'],
  suspended: ['Tạm khoá', 'red'],
  rejected: ['Bị từ chối', 'red'],
};

type Editing =
  | { kind: 'addons'; venue: OwnerVenue }
  | { kind: 'venue'; venue?: OwnerVenue }
  | { kind: 'court'; venueId: number; court?: Court }
  | null;

export function VenuesPage() {
  const { sport } = useMeta();
  const { venues, isLoading } = useOwnerVenues();
  const { can } = useOrg();
  const editable = can('venues.manage');
  const upsell = useFeature('upsell');
  const [editing, setEditing] = useState<Editing>(null);
  const close = (): void => {
    setEditing(null);
  };

  return (
    <>
      <PageHeader title="Cụm sân">
        {editable && (
          <Button
            onClick={() => {
              setEditing({ kind: 'venue' });
            }}
          >
            + Thêm cụm sân
          </Button>
        )}
      </PageHeader>
      {isLoading && <Loading />}
      {!isLoading && venues.length === 0 && <EmptyState icon={Warehouse} text="Chưa có cụm sân nào" />}
      <div className="stack">
        {venues.map((v) => {
          const [label, tone] = VENUE_STATUS[v.status];
          return (
            <div key={v.id} className="card">
              <div className="row between">
                <div>
                  <h3 style={{ margin: 0 }}>
                    {v.name} <Badge tone={tone}>{label}</Badge>
                  </h3>
                  <div className="small muted">
                    {v.address}, {v.district} · {v.open_hour}h–{v.close_hour}h ·{' '}
                    {v.auto_confirm ? 'Tự xác nhận đơn' : 'Duyệt đơn thủ công'}
                  </div>
                  <div className="small">
                    <Stars value={v.rating} /> {v.rating ?? '–'} ({v.review_count} đánh giá)
                  </div>
                </div>
                <div className="row nowrap">
                  {upsell && can('addons') && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditing({ kind: 'addons', venue: v });
                      }}
                    >
                      <ShoppingBag size={14} /> Dịch vụ bán thêm
                    </Button>
                  )}
                  {editable && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditing({ kind: 'venue', venue: v });
                      }}
                    >
                      <Pencil size={14} /> Sửa thông tin
                    </Button>
                  )}
                </div>
              </div>
              {v.status === 'pending' && (
                <p className="small" style={{ color: 'var(--warn)' }}>
                  Cụm sân đang chờ quản trị viên duyệt. Bạn vẫn có thể thêm sân và cấu hình giá trong lúc chờ.
                </p>
              )}
              <div className="table-wrap" style={{ marginTop: 10 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Sân</th>
                      <th>Môn</th>
                      <th className="right">Giá thường</th>
                      <th className="right">Cao điểm</th>
                      <th className="right">Cuối tuần</th>
                      <th>Trạng thái</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {v.courts.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <b>{c.name}</b>
                          <div className="tiny faint">{c.surface}</div>
                        </td>
                        <td>{sport(c.sport).short}</td>
                        <td className="right num">{formatMoney(c.price)}</td>
                        <td className="right num">{c.peak_price ? formatMoney(c.peak_price) : '—'}</td>
                        <td className="right num">{c.weekend_price ? formatMoney(c.weekend_price) : '—'}</td>
                        <td>{c.active ? <Badge tone="green">Mở</Badge> : <Badge>Tạm đóng</Badge>}</td>
                        <td className="right">
                          {editable && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditing({ kind: 'court', venueId: v.id, court: c });
                              }}
                            >
                              Sửa
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {editable && (
                <Button
                  size="sm"
                  variant="secondary"
                  style={{ marginTop: 10 }}
                  onClick={() => {
                    setEditing({ kind: 'court', venueId: v.id });
                  }}
                >
                  + Thêm sân
                </Button>
              )}
            </div>
          );
        })}
      </div>
      {editing?.kind === 'venue' && <VenueFormModal venue={editing.venue} onClose={close} />}
      {editing?.kind === 'addons' && <AddonsModal venue={editing.venue} onClose={close} />}
      {editing?.kind === 'court' && (
        <CourtFormModal venueId={editing.venueId} court={editing.court} onClose={close} />
      )}
    </>
  );
}
