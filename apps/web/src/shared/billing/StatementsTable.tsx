import type { PayoutStatement } from '@sango/shared';
import { formatDate } from '../lib/date';
import { formatMoney } from '../lib/format';
import { Badge } from '../ui/Badges';
import type { ReactNode } from 'react';

/** Bảng đối soát đã chốt (tự động hằng tháng) – dùng cho chủ sân & admin */
export function StatementsTable({
  rows,
  showOrg = false,
  action,
}: {
  rows: PayoutStatement[];
  showOrg?: boolean;
  action?: (s: PayoutStatement) => ReactNode;
}) {
  if (!rows.length) return <p className="small faint">Chưa có kỳ đối soát nào được chốt.</p>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>{showOrg ? 'Tổ chức' : 'Kỳ'}</th>
            <th className="right">Đơn</th>
            <th className="right">Doanh thu online</th>
            <th className="right">Phí sàn</th>
            <th className="right">Chuyển / nộp</th>
            <th>Trạng thái</th>
            {action && <th />}
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id}>
              <td>
                <b>{showOrg ? s.org_name : `Tháng ${s.month.slice(5)}/${s.month.slice(0, 4)}`}</b>
                {showOrg && <div className="tiny faint">{s.bank_info || 'Chưa khai báo tài khoản'}</div>}
              </td>
              <td className="right num">{s.bookings}</td>
              <td className="right num nowrap">{formatMoney(s.gmv)}</td>
              <td className="right num nowrap">{formatMoney(s.commission + s.service_fee)}</td>
              <td className="right num nowrap">
                <b>{s.payout >= 0 ? formatMoney(s.payout) : `−${formatMoney(-s.payout)}`}</b>
                <div className="tiny faint">{s.payout >= 0 ? 'sàn chuyển chủ sân' : 'chủ sân nộp sàn'}</div>
              </td>
              <td>
                {s.status === 'paid' ? (
                  <Badge tone="green">Đã hoàn tất {s.paid_at ? formatDate(s.paid_at) : ''}</Badge>
                ) : (
                  <Badge tone="orange">Chờ chuyển tiền</Badge>
                )}
              </td>
              {action && <td className="right">{action(s)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
