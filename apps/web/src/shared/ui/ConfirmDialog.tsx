import { useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title?: string;
  message: string;
  confirmText?: string;
  danger?: boolean;
  /** Hiện ô nhập lý do (vd. lý do huỷ) */
  reasonPlaceholder?: string;
  onConfirm: (reason: string) => Promise<unknown>;
  onClose: () => void;
}

export function ConfirmDialog({
  title = 'Xác nhận',
  message,
  confirmText = 'Đồng ý',
  danger = false,
  reasonPlaceholder,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const handleConfirm = async (): Promise<void> => {
    setBusy(true);
    try {
      await onConfirm(reason);
      onClose();
    } catch {
      // lỗi đã được nơi gọi hiển thị bằng toast
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Quay lại
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={() => void handleConfirm()}>
            {confirmText}
          </Button>
        </>
      }
    >
      <p>{message}</p>
      {reasonPlaceholder && (
        <textarea
          className="input"
          placeholder={reasonPlaceholder}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
          }}
        />
      )}
    </Modal>
  );
}
