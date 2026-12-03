import type { Voucher } from '@sango/shared';
import { Ticket } from 'lucide-react';
import { formatDate } from '../lib/date';
import { formatMoney } from '../lib/format';
import { Badge } from '../ui/Badges';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

const describe = (v: Voucher): string =>
  v.type === 'percent'
    ? `${String(v.value)}%${v.max_discount ? ` (tối đa ${formatMoney(v.max_discount)})` : ''}`
    : formatMoney(v.value);

export function VoucherTable({
  vouchers,
  onToggle,
}: {
  vouchers: Voucher[];
  onToggle: (voucher: Voucher) => void;
}) {
  if (!vouchers.length) return <EmptyState icon={Ticket} text="Chưa có mã giảm giá nào" />;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Mã</th>
            <th>Phạm vi</th>
            <th>Giảm</th>
            <th className="right">Đơn tối thiểu</th>
            <th className="right">Còn lượt</th>
            <th>Hết hạn</th>
            <th>Trạng thái</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {vouchers.map((v) => (
            <tr key={v.id}>
              <td>
                <b>{v.code}</b>
                <div className="tiny faint">{v.description}</div>
              </td>
              <td>{v.venue_name ?? 'Toàn sàn'}</td>
              <td>{describe(v)}</td>
              <td className="right num">{v.min_order ? formatMoney(v.min_order) : '—'}</td>
              <td className="right num">{v.uses_left}</td>
              <td>{v.valid_to ? formatDate(v.valid_to) : 'Không giới hạn'}</td>
              <td>{v.active ? <Badge tone="green">Đang chạy</Badge> : <Badge>Tạm dừng</Badge>}</td>
              <td className="right">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onToggle(v);
                  }}
                >
                  {v.active ? 'Tạm dừng' : 'Bật lại'}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
