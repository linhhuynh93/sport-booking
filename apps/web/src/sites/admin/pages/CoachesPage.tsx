import type { Coach, CoachStatus } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatMoney } from '@/shared/lib/format';
import { Badge, type Tone } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { ChipGroup } from '@/shared/ui/Tabs';
import { adminApi, adminKeys } from '../api';

const STATUS: Record<CoachStatus, [string, Tone]> = {
  pending: ['Chờ duyệt', 'orange'],
  active: ['Đang nhận học viên', 'green'],
  suspended: ['Tạm khoá', 'red'],
};

/** Duyệt hồ sơ huấn luyện viên */
export function CoachesPage() {
  const { sports, settings } = useMeta();
  const confirm = useConfirm();
  const [status, setStatus] = useState<CoachStatus | ''>('');
  const { data = [], isLoading } = useQuery({ queryKey: adminKeys.coaches, queryFn: adminApi.coaches });
  const update = useApiMutation(
    ({ id, next }: { id: number; next: 'active' | 'suspended' }) => adminApi.setCoachStatus(id, next),
    { success: 'Đã cập nhật hồ sơ HLV', invalidate: [adminKeys.coaches] },
  );
  const ask = (c: Coach, next: 'active' | 'suspended'): void => {
    const approve = next === 'active';
    let verb = 'Khoá';
    if (approve) verb = c.status === 'pending' ? 'Duyệt' : 'Mở lại';
    void confirm({
      title: `${verb} HLV ${c.name}?`,
      message: approve
        ? 'Hồ sơ sẽ hiện ở trang Huấn luyện viên, học viên đặt lịch được ngay.'
        : 'Hồ sơ bị ẩn, học viên không đặt lịch mới được. Buổi đã đặt vẫn giữ nguyên.',
      confirmText: approve ? 'Duyệt' : 'Khoá',
      danger: !approve,
    }).then((ok) => {
      if (ok) update.mutate({ id: c.id, next });
    });
  };
  const rows = status ? data.filter((c) => c.status === status) : data;
  const pending = data.filter((c) => c.status === 'pending').length;

  return (
    <>
      <PageHeader
        title="Huấn luyện viên"
        sub={`HLV đăng hồ sơ, học viên đặt buổi học. SanGo thu ${String(settings.coach_commission_rate)}% mỗi buổi.`}
      />
      <ChipGroup
        items={[
          { value: '', label: 'Tất cả' },
          { value: 'pending', label: `Chờ duyệt (${String(pending)})` },
          { value: 'active', label: 'Đang hoạt động' },
          { value: 'suspended', label: 'Tạm khoá' },
        ]}
        value={status}
        onChange={(v) => {
          setStatus(v);
        }}
      />
      <div className="card table-card" style={{ marginTop: 12 }}>
        {isLoading && <Loading />}
        {!isLoading && rows.length === 0 && <EmptyState icon={GraduationCap} text="Không có hồ sơ nào" />}
        {rows.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>HLV</th>
                  <th>Môn · Khu vực</th>
                  <th className="right">Học phí/giờ</th>
                  <th className="right">Kinh nghiệm</th>
                  <th className="right">Buổi dạy</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td style={{ minWidth: 220 }}>
                      <b>{c.name}</b> <span className="tiny faint">{c.phone}</span>
                      <div className="tiny muted">{c.bio}</div>
                    </td>
                    <td className="small">
                      {sports[c.sport]?.name ?? c.sport}
                      <div className="faint">{c.district}</div>
                    </td>
                    <td className="right num nowrap">{formatMoney(c.price_per_hour)}</td>
                    <td className="right num">{c.experience_years} năm</td>
                    <td className="right num">{c.session_count}</td>
                    <td>
                      <Badge tone={STATUS[c.status][1]}>{STATUS[c.status][0]}</Badge>
                    </td>
                    <td className="right nowrap">
                      {c.status !== 'active' && (
                        <Button
                          size="sm"
                          onClick={() => {
                            ask(c, 'active');
                          }}
                        >
                          {c.status === 'pending' ? 'Duyệt' : 'Mở lại'}
                        </Button>
                      )}
                      {c.status !== 'suspended' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            ask(c, 'suspended');
                          }}
                        >
                          {c.status === 'pending' ? 'Từ chối' : 'Khoá'}
                        </Button>
                      )}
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
