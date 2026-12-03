import { Landmark } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useMeta, useFeature } from '@/shared/hooks/useMeta';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { StatementsTable } from '@/shared/billing/StatementsTable';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { formatMoney } from '@/shared/lib/format';
import { StatCard } from '@/shared/ui/Charts';
import { EmptyState } from '@/shared/ui/EmptyState';
import { TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { adminApi, adminKeys } from '../api';

export function PayoutsPage() {
  const { today } = useMeta();
  const autoPayouts = useFeature('auto_payouts');
  const [month, setMonth] = useState(today.slice(0, 7));
  const { data, isLoading } = useQuery({
    queryKey: adminKeys.payouts(month),
    queryFn: () => adminApi.payouts(month),
  });
  const rows = data?.rows ?? [];
  const sum = (key: 'gmv' | 'commission' | 'collected' | 'payout'): number =>
    rows.reduce((s, r) => s + r[key], 0);

  return (
    <>
      <PageHeader title="Đối soát theo tổ chức">
        <TextInput
          type="month"
          value={month}
          style={{ width: 'auto' }}
          onChange={(e) => {
            if (e.target.value) setMonth(e.target.value);
          }}
        />
      </PageHeader>
      {isLoading ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-4">
            <StatCard label="GMV online" value={formatMoney(sum('gmv'))} />
            <StatCard label="Hoa hồng" value={formatMoney(sum('commission'))} />
            <StatCard label="Sàn thu hộ" value={formatMoney(sum('collected'))} />
            <StatCard
              label="Phải chuyển cho tổ chức"
              value={formatMoney(rows.filter((r) => r.payout > 0).reduce((s, r) => s + r.payout, 0))}
            />
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            {rows.length === 0 ? (
              <EmptyState icon={Landmark} text="Không có giao dịch trong tháng" />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Tổ chức</th>
                      <th>Tài khoản nhận</th>
                      <th className="right">Đơn</th>
                      <th className="right">GMV</th>
                      <th className="right">Thu hộ</th>
                      <th className="right">Hoa hồng</th>
                      <th className="right">Phí tiện ích thu hộ</th>
                      <th className="right">Chuyển / thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <b>{r.name}</b>
                          <div className="tiny faint">{r.phone}</div>
                        </td>
                        <td className="small">
                          {r.bank_info || <span className="faint">Chưa khai báo</span>}
                        </td>
                        <td className="right num">{r.bookings}</td>
                        <td className="right num">{formatMoney(r.gmv)}</td>
                        <td className="right num">{formatMoney(r.collected)}</td>
                        <td className="right num">{formatMoney(r.commission)}</td>
                        <td className="right num">{formatMoney(r.service_fee)}</td>
                        <td
                          className="right num"
                          style={{ color: r.payout >= 0 ? 'var(--brand-600)' : 'var(--danger)' }}
                        >
                          {r.payout >= 0 ? 'Chuyển ' : 'Thu '}
                          {formatMoney(Math.abs(r.payout))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
      {autoPayouts && <StatementsCard month={month} />}
    </>
  );
}

/** Chốt kỳ đối soát: lưu bảng số liệu cố định, chủ sân nhận thông báo, đánh dấu đã chuyển tiền */
function StatementsCard({ month }: { month: string }) {
  const confirm = useConfirm();
  const { data = [] } = useQuery({
    queryKey: adminKeys.statements(month),
    queryFn: () => adminApi.statements(month),
  });
  const close = useApiMutation(() => adminApi.closeStatements(month), {
    success: (r) => `Đã chốt ${String(r.created)} bảng đối soát`,
    invalidate: [adminKeys.statementsAll],
  });
  const paid = useApiMutation((id: number) => adminApi.markStatementPaid(id), {
    success: 'Đã đánh dấu chuyển tiền',
    invalidate: [adminKeys.statementsAll],
  });
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="row between" style={{ marginBottom: 8 }}>
        <div>
          <h3 style={{ margin: 0 }}>Kỳ đối soát đã chốt</h3>
          <div className="small muted">
            Hệ thống tự chốt tháng trước vào đầu mỗi tháng. Có thể chốt tay cho tháng đang xem.
          </div>
        </div>
        <Button
          size="sm"
          loading={close.isPending}
          onClick={() => {
            void confirm({
              title: `Chốt đối soát tháng ${month.slice(5)}/${month.slice(0, 4)}?`,
              message:
                'Tạo bảng đối soát cho các tổ chức chưa có bảng của kỳ này và gửi thông báo cho chủ sân. Bảng đã chốt trước đó giữ nguyên.',
              confirmText: 'Chốt kỳ',
            }).then((ok) => {
              if (ok) close.mutate();
            });
          }}
        >
          Chốt kỳ
        </Button>
      </div>
      <StatementsTable
        rows={data}
        showOrg
        action={(s) =>
          s.status === 'pending' && s.payout > 0 ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                void confirm({
                  title: `Đã chuyển ${formatMoney(s.payout)} cho ${s.org_name}?`,
                  message: `Tài khoản nhận: ${s.bank_info || 'chưa khai báo'}. Chủ sân sẽ nhận thông báo.`,
                  confirmText: 'Đã chuyển tiền',
                }).then((ok) => {
                  if (ok) paid.mutate(s.id);
                });
              }}
            >
              Đã chuyển tiền
            </Button>
          ) : null
        }
      />
    </div>
  );
}
