const DAY_MS = 86_400_000;
const DOW_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const DOW_LONG = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

const toUtc = (date: string): number => Date.parse(`${date}T00:00:00Z`);

export const addDays = (date: string, days: number): string =>
  new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10);

export const dayIndex = (date: string): number => new Date(toUtc(date)).getUTCDay();
export const dowShort = (date: string): string => DOW_SHORT[dayIndex(date)] ?? '';
export const dowLong = (date: string): string => DOW_LONG[dayIndex(date)] ?? '';

/** Mốc thời gian SQLite "YYYY-MM-DD HH:MM:SS" (UTC) → ngày theo giờ máy người dùng "YYYY-MM-DD" */
function localDay(sqliteUtc: string): string {
  const t = new Date(`${sqliteUtc.replace(' ', 'T')}Z`);
  if (Number.isNaN(t.getTime())) return sqliteUtc.slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

/** "2026-12-05" → "05/12/2026". Chuỗi có giờ (timestamp UTC của SQLite) được đổi sang ngày địa phương. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const day = value.length > 10 ? localDay(value) : value;
  const [y, m, d] = day.split('-');
  return `${d ?? ''}/${m ?? ''}/${y ?? ''}`;
}

/** "2026-12-05" → "05/12" */
export function formatDayMonth(value: string): string {
  const [, m, d] = value.split('-');
  return `${d ?? ''}/${m ?? ''}`;
}

/** "Hôm nay" / "Ngày mai" / "Thứ 7, 05/12" */
export function formatDateLabel(date: string, today: string): string {
  if (date === today) return 'Hôm nay';
  if (date === addDays(today, 1)) return 'Ngày mai';
  return `${dowLong(date)}, ${formatDayMonth(date)}`;
}

/** Thời gian tương đối từ chuỗi "YYYY-MM-DD HH:MM:SS" (UTC của SQLite) */
export function timeAgo(sqliteUtc: string): string {
  const seconds = (Date.now() - Date.parse(`${sqliteUtc.replace(' ', 'T')}Z`)) / 1000;
  if (seconds < 60) return 'vừa xong';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} phút trước`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)} giờ trước`;
  if (seconds < 86_400 * 30) return `${Math.floor(seconds / 86_400)} ngày trước`;
  return formatDate(sqliteUtc);
}

export const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from }, (_, i) => from + i);
