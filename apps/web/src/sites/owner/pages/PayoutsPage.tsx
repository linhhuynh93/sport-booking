import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useFeature, useMeta } from '@/shared/hooks/useMeta';
import { StatementsTable } from '@/shared/billing/StatementsTable';
import { formatMoney } from '@/shared/lib/format';
import { StatCard } from '@/shared/ui/Charts';
import { TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { ownerApi, ownerKeys } from '../api';

export function PayoutsPage() {
  const { today } = useMeta();
  const autoPayouts = useFeature('auto_payouts');
  const [month, setMonth] = useState(today.slice(0, 7));
  const { data, isLoading } = useQuery({
    queryKey: ownerKeys.payouts(month),
    queryFn: () => ownerApi.payouts(month),
  });

  return (
    <>
      <PageHeader title="Đối soát">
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
          <div className="grid grid-4">
            <StatCard label="Đơn online" value={String(data.bookings)} />
            <StatCard label="Doanh thu online (GMV)" value={formatMoney(data.gmv)} />
            <StatCard label={`Phí nền tảng (${String(data.rate)}%)`} value={formatMoney(data.commission)} />
            <StatCard
              label="Sàn đã thu hộ"
              value={formatMoney(data.collected)}
              sub="Tiền sân khách trả online"
            />
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3>Kết quả đối soát tháng {month.split('-').reverse().join('/')}</h3>
            <div className="summary-line">
              <span>Tiền sàn thu hộ</span>
              <span>{formatMoney(data.collected)}</span>
            </div>
            <div className="summary-line">
              <span>Trừ phí nền tảng</span>
              <span>−{formatMoney(data.commission)}</span>
            </div>
            {data.service_fee > 0 && (
              <div className="summary-line">
                <span>
                  Phí tiện ích bạn thu hộ sàn{' '}
                  <span className="faint tiny">(khách trả tại sân / chuyển khoản cho bạn)</span>
                </span>
                <span>−{formatMoney(data.service_fee)}</span>
              </div>
            )}
            <div className="summary-line total">
              <span>{data.payout >= 0 ? 'Sàn chuyển cho bạn' : 'Bạn cần nộp cho sàn'}</span>
              <span className="price">{formatMoney(Math.abs(data.payout))}</span>
            </div>
            <p className="small muted">
              Phí nền tảng chỉ tính trên đơn đặt online đã hoàn thành. Khách vãng lai do bạn tự thêm không mất
              phí.
            </p>
          </div>
        </>
      )}
      {autoPayouts && <StatementsCard />}
    </>
  );
}

function StatementsCard() {
  const { data = [] } = useQuery({ queryKey: ownerKeys.statements, queryFn: ownerApi.payoutStatements });
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3>Các kỳ đã chốt</h3>
      <p className="small muted" style={{ marginTop: 0 }}>
        Đầu mỗi tháng SanGo tự chốt đối soát tháng trước và báo cho bạn.
      </p>
      <StatementsTable rows={data} />
    </div>
  );
}
