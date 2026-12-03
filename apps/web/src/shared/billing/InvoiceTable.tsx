import type { Invoice, InvoiceStatus } from '@sango/shared';
import { formatDate } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { Badge, type Tone } from '@/shared/ui/Badges';
import type { ReactNode } from 'react';

export const INVOICE_STATUS: Record<InvoiceStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Chờ thanh toán', tone: 'orange' },
  paid: { label: 'Đã thanh toán', tone: 'green' },
  cancelled: { label: 'Đã huỷ', tone: 'gray' },
};

/** Bảng hoá đơn dịch vụ; `actions` vẽ nút cho từng dòng */
export function InvoiceTable({
  invoices,
  showOrg = false,
  actions,
}: {
  invoices: Invoice[];
  showOrg?: boolean;
  actions?: (invoice: Invoice) => ReactNode;
}) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Mã</th>
            {showOrg && <th>Tổ chức</th>}
            <th>Nội dung</th>
            <th>Ngày tạo</th>
            <th className="right">Số tiền</th>
            <th>Trạng thái</th>
            {actions && <th />}
          </tr>
        </thead>
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv.id}>
              <td className="num">
                <b>{inv.code}</b>
              </td>
              {showOrg && <td className="nowrap">{inv.org_name}</td>}
              <td style={{ minWidth: 200 }}>{inv.description}</td>
              <td className="nowrap">{formatDate(inv.created_at)}</td>
              <td className="right num">{formatMoney(inv.amount)}</td>
              <td className="nowrap">
                <Badge tone={INVOICE_STATUS[inv.status].tone}>{INVOICE_STATUS[inv.status].label}</Badge>
              </td>
              {actions && <td className="right nowrap">{actions(inv)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
