import type { Invoice } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { Check, Receipt, X } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDayMonth } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { BarChart, StatCard } from '@/shared/ui/Charts';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { InvoiceTable } from '@/shared/billing/InvoiceTable';
import { adminApi, adminKeys } from '../api';

const PLAN_NAMES = { free: 'Miễn phí', pro: 'Pro', business: 'Doanh nghiệp' } as const;

/** Doanh thu của sàn theo nguồn + xác nhận hoá đơn dịch vụ chủ sân đã chuyển khoản */
export function RevenuePage() {
  const confirm = useConfirm();
  const { today } = useMeta();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [confirming, setConfirming] = useState<Invoice | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: adminKeys.revenue(month),
    queryFn: () => adminApi.revenue(month),
  });
  const invalidate = [adminKeys.revenueAll, adminKeys.invoicesAll, adminKeys.badges, adminKeys.orgs];
  const markPaid = useApiMutation(adminApi.markInvoicePaid, { invalidate, success: 'Đã kích hoạt dịch vụ' });
  const cancel = useApiMutation(adminApi.cancelInvoice, { invalidate, success: 'Đã huỷ hoá đơn' });

  return (
    <>
      <PageHeader title="Doanh thu sàn" sub="Hoa hồng, phí tiện ích, gói thuê bao và đẩy top">
        <TextInput
          type="month"
          value={month}
          style={{ width: 'auto' }}
          onChange={(e) => {
            if (e.target.value) setMonth(e.target.value);
          }}
        />
      </PageHeader>
      {isLoading || !data ? (
        <Loading />
      ) : (
        <>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
            {data.sources.map((s) => (
              <StatCard
                key={s.key}
                label={s.label}
                value={formatMoney(s.amount)}
                sub={
                  data.total
                    ? `${String(Math.round((s.amount / data.total) * 100))}% tổng doanh thu`
                    : undefined
                }
              />
            ))}
          </div>

          <div className="grid" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', marginTop: 16 }}>
            <div className="card">
              <div className="card-title">
                <h3>Theo ngày</h3>
                <b className="num">Tổng {formatMoney(data.total)}</b>
              </div>
              {data.days.length ? (
                <BarChart
                  data={data.days.map((d) => ({
                    label: formatDayMonth(d.date),
                    commission: d.commission,
                    service_fee: d.service_fee,
                    services: d.services,
                  }))}
                  series={[
                    { key: 'commission', label: 'Hoa hồng', color: 'var(--teal)' },
                    { key: 'service_fee', label: 'Phí tiện ích', color: '#9cc5bc' },
                    { key: 'services', label: 'Gói, đẩy top & banner', color: '#b5e06a' },
                  ]}
                />
              ) : (
                <EmptyState icon={Receipt} text="Chưa có doanh thu trong tháng" />
              )}
            </div>
            <div className="card">
              <h3>Tổ chức theo gói</h3>
              {(Object.keys(PLAN_NAMES) as (keyof typeof PLAN_NAMES)[]).map((p) => (
                <div key={p} className="summary-line">
                  <span>{PLAN_NAMES[p]}</span>
                  <b className="num">{data.plans[p]}</b>
                </div>
              ))}
              <p className="small muted" style={{ marginTop: 10 }}>
                Doanh thu thuê bao định kỳ (MRR) ước tính:{' '}
                <b>{formatMoney(data.plans.pro * 299_000 + data.plans.business * 799_000)}</b>
              </p>
            </div>
          </div>

          <div className="card table-card" style={{ marginTop: 16 }}>
            <div className="card-title">
              <div>
                <h3>Hoá đơn chờ xác nhận ({data.pending.length})</h3>
                <div className="small muted">
                  Đối chiếu sao kê ngân hàng theo mã hoá đơn rồi bấm xác nhận.
                </div>
              </div>
            </div>
            <div style={{ marginTop: 12 }}>
              {data.pending.length ? (
                <InvoiceTable
                  invoices={data.pending}
                  showOrg
                  actions={(inv) => (
                    <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                      <Button
                        size="sm"
                        onClick={() => {
                          setConfirming(inv);
                        }}
                      >
                        <Check size={15} /> Đã nhận tiền
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="icon-only"
                        aria-label="Huỷ hoá đơn"
                        title="Huỷ hoá đơn"
                        onClick={() => {
                          void confirm({
                            title: `Huỷ hoá đơn ${inv.code}?`,
                            message: `${inv.org_name} sẽ không được kích hoạt dịch vụ. Chỉ huỷ khi chắc chắn chưa nhận được tiền.`,
                            confirmText: 'Huỷ hoá đơn',
                            danger: true,
                          }).then((ok) => {
                            if (ok) cancel.mutate(inv.id);
                          });
                        }}
                      >
                        <X size={15} />
                      </Button>
                    </div>
                  )}
                />
              ) : (
                <EmptyState icon={Check} text="Không có hoá đơn nào chờ xác nhận" />
              )}
            </div>
          </div>

          {data.recent.length > 0 && (
            <div className="card table-card" style={{ marginTop: 16 }}>
              <div className="card-title">
                <h3>Hoá đơn gần đây</h3>
              </div>
              <div style={{ marginTop: 12 }}>
                <InvoiceTable invoices={data.recent} showOrg />
              </div>
            </div>
          )}
        </>
      )}
      {confirming && (
        <ConfirmDialog
          title={`Xác nhận đã nhận ${formatMoney(confirming.amount)}?`}
          message={`${confirming.org_name} – ${confirming.description}. Dịch vụ sẽ được kích hoạt ngay và chủ sân nhận thông báo.`}
          confirmText="Xác nhận & kích hoạt"
          onConfirm={() => markPaid.mutateAsync(confirming.id)}
          onClose={() => {
            setConfirming(null);
          }}
        />
      )}
    </>
  );
}
