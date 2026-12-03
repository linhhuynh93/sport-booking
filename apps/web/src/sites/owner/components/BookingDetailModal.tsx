import type { BookingView } from '@sango/shared';
import { formatDate } from '@/shared/lib/date';
import { formatHourRange, formatMoney, PAYMENT_METHOD_LABEL } from '@/shared/lib/format';
import { PaymentBadge, SourceBadge, StatusBadge } from '@/shared/ui/Badges';
import { Modal } from '@/shared/ui/Modal';
import { BookingActions } from './BookingActions';

export function BookingDetailModal({ booking: b, onClose }: { booking: BookingView; onClose: () => void }) {
  const rows: [string, React.ReactNode][] = [
    ['Khách', b.source === 'block' ? '—' : `${b.customer_name} · ${b.customer_phone || 'không có SĐT'}`],
    ['Sân', `${b.court_name} – ${b.venue_name}`],
    ['Thời gian', `${formatDate(b.date)} · ${formatHourRange(b.start_hour, b.end_hour)}`],
    ['Nguồn', <SourceBadge key="s" source={b.source} />],
    ['Trạng thái', <StatusBadge key="st" status={b.status} />],
    [
      'Thanh toán',
      <span key="p">
        {PAYMENT_METHOD_LABEL[b.payment_method]} · <PaymentBadge status={b.payment_status} />
      </span>,
    ],
    ['Tiền sân', formatMoney(b.subtotal)],
    ...(b.discount
      ? ([['Giảm giá', `−${formatMoney(b.discount)} (${b.voucher_code ?? ''})`]] as [string, string][])
      : []),
    ...(b.addons_total
      ? ([['Bán thêm', `${b.addons_summary} · ${formatMoney(b.addons_total)}`]] as [string, string][])
      : []),
    ['Tổng', <b key="t">{formatMoney(b.total)}</b>],
    ...(b.note ? ([['Ghi chú', b.note]] as [string, string][]) : []),
  ];

  return (
    <Modal title={`Đơn ${b.code}`} onClose={onClose}>
      <table className="table">
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <td className="muted" style={{ width: 110 }}>
                {label}
              </td>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 14 }}>
        <BookingActions booking={b} onDone={onClose} />
      </div>
    </Modal>
  );
}
