import type { Invoice, PlanCode } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { CreditCard, Receipt } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { formatDate } from '@/shared/lib/date';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { EmptyState } from '@/shared/ui/EmptyState';
import { formatMoney } from '@/shared/lib/format';
import { Loading } from '@/shared/ui/Spinner';
import { ownerApi, ownerKeys } from '../api';
import { BoostPanel } from '../components/billing/BoostPanel';
import { InvoiceTable } from '@/shared/billing/InvoiceTable';
import { PaymentInfo, PaymentModal } from '../components/billing/PaymentModal';
import { PlanCards } from '../components/billing/PlanCards';
import { PLAN_LABEL } from '../org/permissions';

/** Gói dịch vụ: nâng cấp gói, đẩy top cụm sân, hoá đơn */
export function BillingPage() {
  const { data, isLoading } = useQuery({ queryKey: ownerKeys.billing, queryFn: ownerApi.billing });
  const confirm = useConfirm();
  const [paying, setPaying] = useState<Invoice | null>(null);
  const invalidate = [ownerKeys.billing, ownerKeys.org];
  const create = useApiMutation(ownerApi.createInvoice, {
    invalidate,
    onSuccess: setPaying,
  });
  const cancel = useApiMutation(ownerApi.cancelInvoice, { invalidate, success: 'Đã huỷ hoá đơn' });

  if (isLoading || !data) return <Loading />;
  const pending = data.invoices.filter((i) => i.status === 'pending');

  return (
    <>
      <PageHeader
        title="Gói dịch vụ"
        sub={
          <>
            Đang dùng gói <b>{PLAN_LABEL[data.plan]}</b>
            {data.plan_expires_at && ` · hết hạn ${formatDate(data.plan_expires_at)}`} · hoa hồng đơn online{' '}
            <b>{data.commission_rate}%</b>
          </>
        }
      />

      {pending.map((inv) => (
        <div key={inv.id} className="card" style={{ marginBottom: 16, borderColor: 'var(--accent)' }}>
          <div className="card-title">
            <h3 className="icon-text">
              <CreditCard size={18} /> Chờ thanh toán: {inv.description}
            </h3>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                void confirm({
                  title: `Huỷ hoá đơn ${inv.code}?`,
                  message:
                    'Nếu bạn đã chuyển khoản cho hoá đơn này, đừng huỷ – SanGo sẽ xác nhận trong giờ làm việc.',
                  confirmText: 'Huỷ hoá đơn',
                  danger: true,
                }).then((ok) => {
                  if (ok) cancel.mutate(inv.id);
                });
              }}
            >
              Huỷ hoá đơn
            </Button>
          </div>
          <PaymentInfo invoice={inv} bank={data.platform_bank} />
        </div>
      ))}

      <PlanCards
        billing={data}
        busy={create.isPending}
        onBuy={(plan: Exclude<PlanCode, 'free'>, months) => {
          const info = data.plans.find((x) => x.code === plan);
          const discount = data.prepay_discounts[String(months)] ?? 0;
          const total = Math.round(((info?.price ?? 0) * months * (100 - discount)) / 100 / 1000) * 1000;
          void confirm({
            title: `Đăng ký gói ${info?.name ?? plan} ${String(months)} tháng?`,
            message: (
              <>
                Hệ thống tạo hoá đơn <b>{formatMoney(total)}</b>
                {discount > 0 && ` (đã giảm ${String(discount)}%)`}. Gói được kích hoạt ngay khi SanGo nhận
                được chuyển khoản.
              </>
            ),
            confirmText: 'Tạo hoá đơn',
          }).then((ok) => {
            if (ok) create.mutate({ kind: 'plan', plan, months });
          });
        }}
      />

      <div style={{ marginTop: 20 }}>
        <BoostPanel
          billing={data}
          busy={create.isPending}
          onBuy={(boost, venueId) => {
            const pack = data.boosts.find((b) => b.code === boost);
            const venue = data.venues.find((v) => v.venue_id === venueId);
            void confirm({
              title: `Đẩy top ${venue?.name ?? 'cụm sân'}?`,
              message: (
                <>
                  Gói <b>{pack?.name ?? boost}</b> – {formatMoney(pack?.price)} (giá trước ưu đãi theo gói
                  dịch vụ). Sân lên top ngay khi SanGo nhận được chuyển khoản.
                </>
              ),
              confirmText: 'Tạo hoá đơn',
            }).then((ok) => {
              if (ok) create.mutate({ kind: 'boost', boost, venue_id: venueId });
            });
          }}
        />
      </div>

      <div className="card table-card" style={{ marginTop: 20 }}>
        <div className="card-title">
          <h3 className="icon-text">
            <Receipt size={18} /> Lịch sử hoá đơn
          </h3>
        </div>
        <div style={{ marginTop: 12 }}>
          {data.invoices.length ? (
            <InvoiceTable invoices={data.invoices} />
          ) : (
            <EmptyState icon={Receipt} text="Chưa có hoá đơn nào" />
          )}
        </div>
      </div>

      {paying && (
        <PaymentModal
          invoice={paying}
          bank={data.platform_bank}
          onClose={() => {
            setPaying(null);
          }}
        />
      )}
    </>
  );
}
