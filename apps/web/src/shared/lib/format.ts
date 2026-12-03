import type { PaymentMethod, PaymentStatus } from '@sango/shared';

export const formatMoney = (n: number | null | undefined): string => `${(n ?? 0).toLocaleString('vi-VN')}đ`;

/** 1500000 → "1.5tr", 80000 → "80k" */
export function formatMoneyShort(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${(n / 1e9).toFixed(1).replace('.0', '')} tỷ`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(1).replace('.0', '')}tr`;
  if (abs >= 1e3) return `${Math.round(n / 1e3)}k`;
  return String(n);
}

export const pad2 = (n: number): string => String(n).padStart(2, '0');
export const formatHourRange = (start: number, end: number): string => `${pad2(start)}:00 – ${pad2(end)}:00`;

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: 'Tiền mặt tại sân',
  transfer: 'Chuyển khoản',
  online: 'Ví điện tử / thẻ',
  corporate: 'Tài khoản doanh nghiệp',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: 'Chưa thanh toán',
  paid: 'Đã thanh toán',
  refunded: 'Đã hoàn tiền',
  partial_refund: 'Hoàn 50%',
};

export const SOURCE_LABEL = { online: 'Online', walkin: 'Vãng lai', block: 'Khoá lịch' } as const;

/** Nối className, bỏ giá trị falsy */
export const cn = (...classes: (string | false | null | undefined)[]): string =>
  classes.filter(Boolean).join(' ');

/** Màu nền cover cho cụm sân (không cần ảnh) */
const COVERS: [string, string][] = [
  ['#0f9d58', '#2dd4a0'],
  ['#2563eb', '#60a5fa'],
  ['#ea580c', '#fbbf24'],
  ['#7c3aed', '#c084fc'],
  ['#0e7490', '#22d3ee'],
  ['#be123c', '#fb7185'],
  ['#4d7c0f', '#a3e635'],
  ['#1e3a8a', '#818cf8'],
];
export function coverGradient(id: number): string {
  const [a, b] = COVERS[(id - 1) % COVERS.length] ?? COVERS[0] ?? ['#0f9d58', '#2dd4a0'];
  return `linear-gradient(135deg, ${a}, ${b})`;
}
