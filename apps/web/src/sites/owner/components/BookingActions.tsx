import type { BookingStatus, BookingView } from '@sango/shared';
import { Banknote } from 'lucide-react';
import { useState } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { Button } from '@/shared/ui/Button';
import { type ConfirmOptions, useConfirm } from '@/shared/ui/Confirm';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { formatMoney } from '@/shared/lib/format';
import { ownerApi, ownerKeys } from '../api';

const TRANSITIONS: Partial<Record<BookingStatus, BookingStatus[]>> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'no_show', 'cancelled'],
  no_show: ['completed'],
};

const ACTION_LABEL: Partial<Record<BookingStatus, string>> = {
  confirmed: 'Xác nhận',
  completed: 'Hoàn thành',
  no_show: 'Không đến',
  cancelled: 'Huỷ',
};

const STATUS_CONFIRM: Partial<Record<BookingStatus, (b: BookingView) => ConfirmOptions>> = {
  confirmed: (b) => ({
    title: `Xác nhận đơn ${b.code}?`,
    message: `${b.customer_name} sẽ nhận thông báo sân đã được giữ.`,
    confirmText: 'Xác nhận đơn',
  }),
  completed: (b) => ({
    title: `Hoàn thành đơn ${b.code}?`,
    message: 'Đơn được đánh dấu đã chơi xong và khách có thể để lại đánh giá.',
    confirmText: 'Hoàn thành',
  }),
};

/** Các nút chuyển trạng thái đơn + đánh dấu đã thu tiền */
export function BookingActions({ booking, onDone }: { booking: BookingView; onDone?: () => void }) {
  const confirm = useConfirm();
  const [confirming, setConfirming] = useState<'cancelled' | 'no_show' | null>(null);
  const options = { invalidate: [...ownerKeys.bookingRelated], onSuccess: onDone };
  const change = useApiMutation(
    ({ status, reason }: { status: BookingStatus; reason?: string }) =>
      ownerApi.changeStatus(booking.id, status, reason),
    { ...options, success: 'Đã cập nhật đơn' },
  );
  const paid = useApiMutation(() => ownerApi.markPaid(booking.id), {
    ...options,
    success: 'Đã ghi nhận thanh toán',
  });

  const next = TRANSITIONS[booking.status] ?? [];
  const canMarkPaid =
    booking.payment_status === 'unpaid' && booking.status !== 'cancelled' && booking.source !== 'block';

  return (
    <div className="row nowrap" style={{ gap: 6 }}>
      {next.map((status) => (
        <Button
          key={status}
          size="sm"
          variant={status === 'cancelled' || status === 'no_show' ? 'ghost' : 'primary'}
          disabled={change.isPending}
          onClick={() => {
            if (status === 'cancelled' || status === 'no_show') {
              setConfirming(status);
              return;
            }
            void confirm(STATUS_CONFIRM[status]?.(booking) ?? { title: 'Cập nhật đơn?' }).then((ok) => {
              if (ok) change.mutate({ status });
            });
          }}
        >
          {ACTION_LABEL[status]}
        </Button>
      ))}
      {canMarkPaid && (
        <Button
          size="sm"
          variant="secondary"
          loading={paid.isPending}
          onClick={() => {
            void confirm({
              title: `Đã thu tiền đơn ${booking.code}?`,
              message: (
                <>
                  Ghi nhận đã thu <b>{formatMoney(booking.total + booking.service_fee)}</b> từ{' '}
                  {booking.customer_name}. Khoản này sẽ được tính khi đối soát với SanGo.
                </>
              ),
              confirmText: 'Đã thu tiền',
            }).then((ok) => {
              if (ok) paid.mutate();
            });
          }}
        >
          <Banknote size={15} /> Đã thu
        </Button>
      )}
      {confirming && (
        <ConfirmDialog
          title={confirming === 'cancelled' ? `Huỷ đơn ${booking.code}?` : 'Đánh dấu khách không đến?'}
          message={
            confirming === 'cancelled'
              ? 'Khách sẽ được thông báo và hoàn tiền nếu đã thanh toán online.'
              : 'Khách sẽ bị trừ điểm uy tín. Chỉ dùng khi khách bỏ sân không báo.'
          }
          danger
          reasonPlaceholder={confirming === 'cancelled' ? 'Lý do huỷ (gửi cho khách)' : undefined}
          onConfirm={(reason) => change.mutateAsync({ status: confirming, reason })}
          onClose={() => {
            setConfirming(null);
          }}
        />
      )}
    </div>
  );
}
