import type { Invoice } from '@sango/shared';
import { Copy } from 'lucide-react';
import { formatMoney } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { useToast } from '@/shared/ui/Toast';

/** Hướng dẫn chuyển khoản cho 1 hoá đơn dịch vụ */
export function PaymentInfo({ invoice, bank }: { invoice: Invoice; bank: string }) {
  const toast = useToast();
  const copy = (text: string): void => {
    void navigator.clipboard.writeText(text).then(() => {
      toast.success('Đã sao chép');
    });
  };
  return (
    <div className="pay-box stack">
      <div className="summary-line">
        <span className="muted">Số tiền</span>
        <b className="num">{formatMoney(invoice.amount)}</b>
      </div>
      <div className="summary-line">
        <span className="muted">Tài khoản nhận</span>
        <span className="right">{bank}</span>
      </div>
      <div className="summary-line" style={{ alignItems: 'center' }}>
        <span className="muted">Nội dung chuyển khoản</span>
        <span className="row" style={{ gap: 6 }}>
          <span className="code">{invoice.code}</span>
          <Button
            size="sm"
            variant="ghost"
            className="icon-only"
            aria-label="Sao chép mã"
            onClick={() => {
              copy(invoice.code);
            }}
          >
            <Copy size={15} />
          </Button>
        </span>
      </div>
    </div>
  );
}

export function PaymentModal({
  invoice,
  bank,
  onClose,
}: {
  invoice: Invoice;
  bank: string;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Thanh toán hoá đơn"
      onClose={onClose}
      footer={<Button onClick={onClose}>Tôi đã chuyển khoản</Button>}
    >
      <p>
        <b>{invoice.description}</b>
      </p>
      <PaymentInfo invoice={invoice} bank={bank} />
      <p className="small muted" style={{ marginTop: 12 }}>
        Ghi đúng nội dung chuyển khoản để hệ thống đối chiếu. Dịch vụ được kích hoạt ngay khi SanGo xác nhận
        đã nhận tiền (thường trong 1–2 giờ làm việc), bạn sẽ nhận được thông báo.
      </p>
    </Modal>
  );
}
