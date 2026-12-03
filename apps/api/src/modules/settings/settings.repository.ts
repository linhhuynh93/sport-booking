import type { Settings } from '@sango/shared';
import { execute, queryAll } from '../../db/connection.js';

const DEFAULTS: Settings = {
  commission_rate: 10, // % hoa hồng trên đơn online
  cancel_min_hours: 2, // không được huỷ trên app khi còn < X giờ
  full_refund_hours: 24, // huỷ trước >= X giờ được hoàn 100%
  max_days_ahead: 30, // đặt trước tối đa X ngày
  platform_name: 'SanGo',
  service_fee: 2000, // phí tiện ích mỗi đơn online (đồng)
  platform_bank: 'Vietcombank · 0071000123456 · CONG TY SANGO',
  addon_commission_rate: 10, // % trên dịch vụ bán thêm
  plus_price: 49_000, // SanGo+ mỗi tháng
  plus_days_ahead: 45,
  tournament_commission_rate: 10,
  coach_commission_rate: 15,
  corporate_fee_rate: 5, // % phí quản lý khi doanh nghiệp nạp tiền
};

/** Cấu hình đọc rất thường xuyên → giữ bản sao trong bộ nhớ, làm mới mỗi CACHE_MS và ngay khi lưu */
const CACHE_MS = 15_000;
let cache: Settings = DEFAULTS;

function fromRows(rows: { key: string; value: string }[]): Settings {
  const raw = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    commission_rate: Number(raw.commission_rate ?? DEFAULTS.commission_rate),
    cancel_min_hours: Number(raw.cancel_min_hours ?? DEFAULTS.cancel_min_hours),
    full_refund_hours: Number(raw.full_refund_hours ?? DEFAULTS.full_refund_hours),
    max_days_ahead: Number(raw.max_days_ahead ?? DEFAULTS.max_days_ahead),
    platform_name: raw.platform_name ?? DEFAULTS.platform_name,
    service_fee: Number(raw.service_fee ?? DEFAULTS.service_fee),
    platform_bank: raw.platform_bank ?? DEFAULTS.platform_bank,
    addon_commission_rate: Number(raw.addon_commission_rate ?? DEFAULTS.addon_commission_rate),
    plus_price: Number(raw.plus_price ?? DEFAULTS.plus_price),
    plus_days_ahead: Number(raw.plus_days_ahead ?? DEFAULTS.plus_days_ahead),
    tournament_commission_rate: Number(raw.tournament_commission_rate ?? DEFAULTS.tournament_commission_rate),
    coach_commission_rate: Number(raw.coach_commission_rate ?? DEFAULTS.coach_commission_rate),
    corporate_fee_rate: Number(raw.corporate_fee_rate ?? DEFAULTS.corporate_fee_rate),
  };
}

export const settingsRepository = {
  async ensureDefaults(): Promise<void> {
    for (const [key, value] of Object.entries(DEFAULTS)) {
      await execute(
        'INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT DO NOTHING',
        key,
        String(value),
      );
    }
  },

  /** Đọc lại từ CSDL vào bộ nhớ */
  async refresh(): Promise<Settings> {
    cache = fromRows(await queryAll<{ key: string; value: string }>('SELECT key, value FROM settings'));
    return cache;
  },

  async startCache(): Promise<NodeJS.Timeout> {
    await this.refresh();
    return setInterval(() => {
      this.refresh().catch((error: unknown) => {
        console.error('[settings] Không làm mới được cấu hình:', error);
      });
    }, CACHE_MS).unref();
  },

  /** Cấu hình hiện tại (từ bộ nhớ) */
  get(): Settings {
    return cache;
  },

  async update(values: Partial<Settings>): Promise<void> {
    for (const [key, value] of Object.entries(values)) {
      await execute('UPDATE settings SET value = ? WHERE key = ?', String(value), key);
    }
    await this.refresh();
  },
};
