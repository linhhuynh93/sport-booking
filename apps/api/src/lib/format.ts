export const formatMoney = (amount: number): string => `${amount.toLocaleString('vi-VN')}đ`;

/** "17h-19h ngày 2026-12-05" */
export const formatSlot = (date: string, start: number, end: number): string =>
  `${start}h-${end}h ngày ${date}`;
