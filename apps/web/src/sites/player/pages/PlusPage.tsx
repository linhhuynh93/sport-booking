import { useQuery } from '@tanstack/react-query';
import { CalendarPlus, Gift, Percent, Star } from 'lucide-react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { formatDate } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { Loading } from '@/shared/ui/Spinner';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/common';
import { playerApi, playerKeys } from '../api';

/** Số tháng → số tháng phải trả (12 tháng tặng 2) – khớp với API */
const TERMS: { months: number; paid: number; label: string }[] = [
  { months: 1, paid: 1, label: '1 tháng' },
  { months: 3, paid: 3, label: '3 tháng' },
  { months: 12, paid: 10, label: '12 tháng · tặng 2 tháng' },
];

export function PlusPage() {
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: playerKeys.plus, queryFn: playerApi.plus });
  const subscribe = useApiMutation((months: number) => playerApi.subscribePlus(months), {
    success: (s) => `Bạn là hội viên SanGo+ đến ${formatDate(s.until ?? '')}`,
    invalidate: [playerKeys.plus],
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me });
    },
  });
  if (isLoading || !data) return <Loading />;

  const benefits = [
    {
      icon: Percent,
      title: 'Miễn phí tiện ích',
      text: `Không mất ${formatMoney(data.service_fee)} phí tiện ích cho mỗi đơn đặt online.`,
    },
    {
      icon: CalendarPlus,
      title: `Đặt trước ${String(data.days_ahead)} ngày`,
      text: `Giữ giờ đẹp sớm hơn người khác (thường chỉ ${String(data.standard_days_ahead)} ngày).`,
    },
    { icon: Gift, title: 'Ưu đãi hội viên', text: 'Nhận mã giảm giá riêng từ các sân đối tác mỗi tháng.' },
  ];

  return (
    <div className="container page">
      <div className="plus-hero card">
        <span className="eyebrow">
          <Star size={14} /> SanGo+
        </span>
        <h1>Chơi nhiều hơn, trả ít hơn.</h1>
        <p className="muted">
          Gói hội viên cho người chơi thường xuyên – chỉ {formatMoney(data.price)}/tháng.
        </p>
        {data.active ? (
          <Badge tone="green">Đang là hội viên đến {formatDate(data.until ?? '')}</Badge>
        ) : (
          <Badge tone="gray">Bạn chưa là hội viên</Badge>
        )}
      </div>

      <div className="grid grid-3" style={{ margin: '18px 0' }}>
        {benefits.map((b) => (
          <div key={b.title} className="card why-card">
            <b.icon size={22} />
            <h3>{b.title}</h3>
            <p className="small muted">{b.text}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-3">
        {TERMS.map((t) => {
          const amount = data.price * t.paid;
          return (
            <div key={t.months} className="card center">
              <h3>{t.label}</h3>
              <div className="price" style={{ fontSize: 26 }}>
                {formatMoney(amount)}
              </div>
              <p className="tiny faint">≈ {formatMoney(Math.round(amount / t.months))}/tháng</p>
              <Button
                block
                loading={subscribe.isPending && subscribe.variables === t.months}
                onClick={() => {
                  void confirm({
                    title: `${data.active ? 'Gia hạn' : 'Tham gia'} SanGo+ ${t.label}?`,
                    message: `Thanh toán ${formatMoney(amount)} qua ví điện tử / thẻ (mô phỏng cổng thanh toán).${data.active ? ' Thời hạn được cộng dồn.' : ''}`,
                    confirmText: `Thanh toán ${formatMoney(amount)}`,
                  }).then((ok) => {
                    if (ok) subscribe.mutate(t.months);
                  });
                }}
              >
                {data.active ? 'Gia hạn' : 'Tham gia'}
              </Button>
            </div>
          );
        })}
      </div>

      {data.orders.length > 0 && (
        <div className="card" style={{ marginTop: 18 }}>
          <h3>Lịch sử thanh toán</h3>
          {data.orders.map((o) => (
            <div key={o.id} className="list-row split small">
              <span>
                <b>{o.code}</b> · {o.months} tháng
              </span>
              <span>
                {formatMoney(o.amount)} · <span className="faint">{formatDate(o.created_at)}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
