import type { AdminOrg, PlanCode } from '@sango/shared';
import { Building2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { addDays, formatDate } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Select, TextInput } from '@/shared/ui/Field';
import { OrgMark } from '@/shared/ui/OrgMark';
import { Loading } from '@/shared/ui/Spinner';
import { adminApi, adminKeys } from '../api';

/** Danh sách tổ chức chủ sân – admin khoá / mở cả tổ chức */
const PLAN_NAMES = { free: 'Miễn phí', pro: 'Pro', business: 'Doanh nghiệp' } as const;

export function OrgsPage() {
  const confirm = useConfirm();
  const { today } = useMeta();
  const [q, setQ] = useState('');
  const [suspending, setSuspending] = useState<AdminOrg | null>(null);
  const { data = [], isLoading } = useQuery({ queryKey: adminKeys.orgs, queryFn: adminApi.orgs });
  const setStatus = useApiMutation(
    ({ org, reason }: { org: AdminOrg; reason: string }) =>
      adminApi.setOrgStatus(org.id, org.status === 'active' ? 'suspended' : 'active', reason),
    { success: 'Đã cập nhật tổ chức', invalidate: [adminKeys.orgs, adminKeys.venuesAll] },
  );

  const setPlan = useApiMutation(
    ({ id, plan, expiresAt }: { id: number; plan: PlanCode; expiresAt: string | null }) =>
      adminApi.setOrgPlan(id, plan, expiresAt),
    { success: 'Đã đổi gói (tặng 30 ngày)', invalidate: [adminKeys.orgs] },
  );
  const needle = q.trim().toLowerCase();
  const shown = needle
    ? data.filter((o) =>
        [o.name, o.slug, o.owner_name ?? '', o.owner_phone ?? ''].some((s) =>
          s.toLowerCase().includes(needle),
        ),
      )
    : data;

  return (
    <>
      <PageHeader title="Tổ chức chủ sân">
        <TextInput
          placeholder="Tên, slug, chủ sở hữu…"
          style={{ width: 240 }}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
          }}
        />
      </PageHeader>
      <div className="card">
        {isLoading && <Loading />}
        {!isLoading && shown.length === 0 && <EmptyState icon={Building2} text="Không có tổ chức nào" />}
        {shown.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Tổ chức</th>
                  <th>Chủ sở hữu</th>
                  <th className="right">Cụm sân</th>
                  <th className="right">Thành viên</th>
                  <th className="right">GMV tháng</th>
                  <th>Gói</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <span className="row nowrap" style={{ gap: 10 }}>
                        <OrgMark name={o.name} color={o.brand_color} />
                        <b>{o.name}</b>
                      </span>
                      <div className="tiny faint">
                        <a href={`/o/${o.slug}`} target="_blank" rel="noreferrer">
                          /o/{o.slug}
                        </a>
                        {o.custom_domain && ` · ${o.custom_domain}`} · tạo {formatDate(o.created_at)}
                      </div>
                    </td>
                    <td>
                      {o.owner_name ?? '–'}
                      <div className="tiny faint">{o.owner_phone}</div>
                    </td>
                    <td className="right num">{o.venue_count}</td>
                    <td className="right num">{o.member_count}</td>
                    <td className="right num">{formatMoney(o.gmv_month)}</td>
                    <td>
                      <Select
                        value={o.plan}
                        style={{ width: 'auto', height: 32 }}
                        aria-label="Đổi gói"
                        title={
                          o.plan_expires_at && o.plan !== 'free' ? `Hết hạn ${o.plan_expires_at}` : undefined
                        }
                        onChange={(e) => {
                          const plan = e.target.value as PlanCode;
                          void confirm({
                            title: `Đổi gói của ${o.name}?`,
                            message:
                              plan === 'free'
                                ? 'Tổ chức về gói Miễn phí ngay: hoa hồng theo mức chung, website tên miền con và tên miền riêng tạm tắt.'
                                : `Tặng gói ${PLAN_NAMES[plan]} 30 ngày (đến ${formatDate(addDays(today, 30))}) mà không tạo hoá đơn. Dùng khi khuyến mãi hoặc xử lý khiếu nại.`,
                            confirmText: 'Đổi gói',
                            danger: plan === 'free',
                          }).then((ok) => {
                            if (ok)
                              setPlan.mutate({
                                id: o.id,
                                plan,
                                expiresAt: plan === 'free' ? null : addDays(today, 30),
                              });
                          });
                        }}
                      >
                        <option value="free">Miễn phí</option>
                        <option value="pro">Pro</option>
                        <option value="business">Doanh nghiệp</option>
                      </Select>
                      {o.plan !== 'free' && o.plan_expires_at && (
                        <div className="tiny faint">đến {formatDate(o.plan_expires_at)}</div>
                      )}
                    </td>
                    <td>
                      {o.status === 'active' ? (
                        <Badge tone="green">Hoạt động</Badge>
                      ) : (
                        <Badge tone="red">Đã khoá</Badge>
                      )}
                    </td>
                    <td className="right">
                      {o.status === 'active' ? (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            setSuspending(o);
                          }}
                        >
                          Khoá
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={setStatus.isPending}
                          onClick={() => {
                            void confirm({
                              title: `Mở khoá ${o.name}?`,
                              message:
                                'Các cụm sân của tổ chức hiện lại cho người chơi và nhận đặt sân bình thường.',
                              confirmText: 'Mở khoá',
                            }).then((ok) => {
                              if (ok) setStatus.mutate({ org: o, reason: '' });
                            });
                          }}
                        >
                          Mở khoá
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
      {suspending && (
        <ConfirmDialog
          title={`Khoá tổ chức ${suspending.name}?`}
          message="Toàn bộ cụm sân của tổ chức sẽ bị ẩn khỏi trang đặt sân, thành viên không vào được trang quản lý."
          confirmText="Khoá tổ chức"
          danger
          reasonPlaceholder="Lý do (gửi tới chủ sở hữu)"
          onConfirm={(reason) => setStatus.mutateAsync({ org: suspending, reason })}
          onClose={() => {
            setSuspending(null);
          }}
        />
      )}
    </>
  );
}
