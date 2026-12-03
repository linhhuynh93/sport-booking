import type { Voucher } from '@sango/shared';
import type { ConfirmOptions } from '../ui/Confirm';

/** Nội dung hộp thoại khi bật / tắt mã giảm giá */
export const voucherToggleConfirm = (v: Voucher): ConfirmOptions =>
  v.active
    ? {
        title: `Tắt mã ${v.code}?`,
        message: 'Người chơi sẽ không dùng được mã này nữa. Bạn có thể bật lại bất cứ lúc nào.',
        confirmText: 'Tắt mã',
        danger: true,
      }
    : {
        title: `Bật lại mã ${v.code}?`,
        message: `Mã dùng được ngay, còn ${String(v.uses_left)} lượt.`,
        confirmText: 'Bật mã',
      };
