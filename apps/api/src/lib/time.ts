import type { NowVN } from '@sango/shared';

/** Mọi ngày giờ nghiệp vụ tính theo múi giờ Việt Nam */
const TIME_ZONE = 'Asia/Ho_Chi_Minh';
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const DAY_MS = 86_400_000;

export function nowVN(): NowVN {
  const parts = Object.fromEntries(formatter.formatToParts(new Date()).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year ?? ''}-${parts.month ?? ''}-${parts.day ?? ''}`,
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

export const todayVN = (): string => nowVN().date;

const toUtc = (date: string): number => Date.parse(`${date}T00:00:00Z`);

export function addDays(date: string, days: number): string {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export const dayOfWeek = (date: string): number => new Date(toUtc(date)).getUTCDay();

export const isWeekend = (date: string): boolean => [0, 6].includes(dayOfWeek(date));

export function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toUtc(value));
}

/** Số giờ từ thời điểm hiện tại đến (date, hour) – âm nếu đã qua */
export function hoursUntil(date: string, hour: number): number {
  const now = nowVN();
  const days = (toUtc(date) - toUtc(now.date)) / DAY_MS;
  return days * 24 + hour - (now.hour + now.minute / 60);
}

export const currentMonth = (): string => todayVN().slice(0, 7);
