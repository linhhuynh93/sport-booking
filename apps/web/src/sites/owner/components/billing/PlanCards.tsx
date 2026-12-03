import type { BillingOverview, PlanCode } from '@sango/shared';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { cn, formatMoney } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { ChipGroup } from '@/shared/ui/Tabs';

interface PlanCardsProps {
  billing: BillingOverview;
  busy: boolean;
  onBuy: (plan: Exclude<PlanCode, 'free'>, months: number) => void;
}

function buttonVariant(current: boolean, code: PlanCode): 'secondary' | 'accent' | 'primary' {
  if (current) return 'secondary';
  return code === 'pro' ? 'accent' : 'primary';
}

/** Bảng so sánh 3 gói + chọn số tháng trả trước */
export function PlanCards({ billing, busy, onBuy }: PlanCardsProps) {
  const [months, setMonths] = useState('1');
  const discount = billing.prepay_discounts[months] ?? 0;
  const monthOptions = Object.entries(billing.prepay_discounts).map(([m, d]) => ({
    value: m,
    label: d > 0 ? `${m} tháng · −${String(d)}%` : `${m} tháng`,
  }));

  return (
    <>
      <div className="row between" style={{ marginBottom: 12 }}>
        <span className="muted small">Trả trước càng dài càng rẻ</span>
        <ChipGroup items={monthOptions} value={months} onChange={setMonths} />
      </div>
      <div className="plan-grid">
        {billing.plans.map((plan) => {
          const current = plan.code === billing.plan;
          const total = Math.round((plan.price * Number(months) * (100 - discount)) / 100 / 1000) * 1000;
          const code = plan.code;
          return (
            <div key={code} className={cn('plan', current && 'current')}>
              {code === 'pro' && !current && <span className="ribbon">Phổ biến</span>}
              <div className="row between">
                <h3 style={{ margin: 0 }}>{plan.name}</h3>
                {current && <span className="badge green">Đang dùng</span>}
              </div>
              <div className="price">
                {plan.price ? formatMoney(plan.price) : '0đ'}
                <small> /tháng</small>
              </div>
              <div className="small muted">
                Hoa hồng đơn online:{' '}
                <b style={{ color: 'var(--ink)' }}>
                  {plan.commission_rate ?? billing.commission_rate}%{code === 'free' && current ? '' : ''}
                </b>
              </div>
              <ul>
                {plan.highlights.map((h) => (
                  <li key={h}>
                    <Check size={16} /> {h}
                  </li>
                ))}
              </ul>
              {code === 'free' ? (
                <Button variant="secondary" disabled>
                  {current ? 'Gói hiện tại' : 'Tự về gói này khi hết hạn'}
                </Button>
              ) : (
                <Button
                  variant={buttonVariant(current, code)}
                  loading={busy}
                  onClick={() => {
                    onBuy(code, Number(months));
                  }}
                >
                  {current ? 'Gia hạn' : 'Nâng cấp'} · {formatMoney(total)}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
