/**
 * Feature toggle: bật/tắt chức năng theo giai đoạn (lưu trong bảng settings, khoá "feature.<key>").
 * Chức năng tắt → API trả 404, giao diện ẩn mục tương ứng.
 */
import type { FeatureFlags, FeatureInfo, FeatureKey } from '@sango/shared';
import { Router, type RequestHandler } from 'express';
import { execute, queryAll } from '../../db/connection.js';
import { notFound } from '../../lib/errors.js';
import { parse, z } from '../../lib/validation.js';

type FeatureDef = Omit<FeatureInfo, 'key' | 'enabled'>;

export const FEATURES: Record<FeatureKey, FeatureDef> = {
  upsell: {
    phase: 2,
    group: 'Kiếm tiền',
    name: 'Bán thêm khi đặt sân',
    description: 'Chủ sân bán kèm thuê vợt/bóng, nước, trọng tài, quay video. Sàn thu % trên phần bán thêm.',
    where: 'Chủ sân → Cụm sân → Dịch vụ bán thêm · Người chơi chọn khi đặt sân',
  },
  membership: {
    phase: 2,
    group: 'Kiếm tiền',
    name: 'Hội viên SanGo+',
    description: 'Gói tháng cho người chơi: miễn phí tiện ích, đặt trước xa hơn.',
    where: 'Người chơi → SanGo+',
  },
  affiliate: {
    phase: 2,
    group: 'Kiếm tiền',
    name: 'Affiliate dụng cụ thể thao',
    description: 'Gợi ý dụng cụ theo môn với link Shopee/Lazada/Tiki, nhận hoa hồng từ sàn TMĐT.',
    where: 'Admin → Affiliate · Trang cụm sân của người chơi',
  },
  site_themes: {
    phase: 2,
    group: 'Tổ chức',
    name: 'Giao diện website riêng',
    description: 'Chủ sân chọn giao diện (sáng, tối, nổi bật, tối giản) cho website riêng.',
    where: 'Chủ sân → Tổ chức & website',
  },
  pwa: {
    phase: 2,
    group: 'Khác',
    name: 'Ứng dụng di động (PWA)',
    description: 'Cài SanGo lên màn hình chính điện thoại như một ứng dụng, mở nhanh, chạy toàn màn hình.',
    where: 'Người chơi → nút "Cài ứng dụng"',
  },
  tournaments: {
    phase: 3,
    group: 'Kiếm tiền',
    name: 'Giải đấu & sự kiện',
    description: 'Chủ sân tổ chức giải phong trào, người chơi đăng ký đội và đóng lệ phí. Sàn thu %.',
    where: 'Chủ sân → Giải đấu · Người chơi → Giải đấu',
  },
  coaches: {
    phase: 3,
    group: 'Kiếm tiền',
    name: 'Huấn luyện viên',
    description: 'HLV đăng hồ sơ, người chơi đặt buổi học. Sàn thu % học phí.',
    where: 'Người chơi → HLV · Admin → Huấn luyện viên',
  },
  corporate: {
    phase: 3,
    group: 'Kiếm tiền',
    name: 'Gói doanh nghiệp (B2B)',
    description: 'Công ty nạp tiền cho nhân viên đặt sân, xuất hoá đơn VAT. Sàn thu phí quản lý khi nạp.',
    where: 'Admin → Doanh nghiệp · Người chơi trả bằng tài khoản công ty',
  },
  domain_verify: {
    phase: 3,
    group: 'Tổ chức',
    name: 'Xác minh tên miền riêng',
    description: 'Tên miền riêng chỉ chạy sau khi chủ sân thêm bản ghi TXT và hệ thống xác minh tự động.',
    where: 'Chủ sân → Tổ chức & website',
  },
  auto_payouts: {
    phase: 3,
    group: 'Khác',
    name: 'Tự động đối soát',
    description: 'Đầu mỗi tháng tự chốt bảng đối soát tháng trước cho từng tổ chức và báo cho chủ sân.',
    where: 'Admin → Đối soát · Chủ sân → Đối soát',
  },
};

export const FEATURE_KEYS = Object.keys(FEATURES) as FeatureKey[];
const settingKey = (key: FeatureKey): string => `feature.${key}`;

/** Cờ chức năng giữ trong bộ nhớ (đọc ở mọi request), làm mới mỗi CACHE_MS và ngay khi bật/tắt */
const CACHE_MS = 15_000;
let cache = Object.fromEntries(FEATURE_KEYS.map((k) => [k, false])) as FeatureFlags;

export const featuresRepository = {
  async ensureDefaults(): Promise<void> {
    // mặc định tắt: admin bật dần theo giai đoạn
    for (const key of FEATURE_KEYS) {
      await execute(
        'INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT DO NOTHING',
        settingKey(key),
        '0',
      );
    }
  },

  async refresh(): Promise<FeatureFlags> {
    const rows = await queryAll<{ key: string; value: string }>(
      "SELECT key, value FROM settings WHERE key LIKE 'feature.%'",
    );
    const on = new Set(rows.filter((r) => r.value === '1').map((r) => r.key));
    cache = Object.fromEntries(FEATURE_KEYS.map((k) => [k, on.has(settingKey(k))])) as FeatureFlags;
    return cache;
  },

  async startCache(): Promise<NodeJS.Timeout> {
    await this.refresh();
    return setInterval(() => {
      this.refresh().catch((error: unknown) => {
        console.error('[features] Không làm mới được cờ chức năng:', error);
      });
    }, CACHE_MS).unref();
  },

  flags(): FeatureFlags {
    return cache;
  },

  list(): FeatureInfo[] {
    const flags = this.flags();
    return FEATURE_KEYS.map((key) => ({ key, ...FEATURES[key], enabled: flags[key] }));
  },

  async set(keys: FeatureKey[], enabled: boolean): Promise<void> {
    for (const key of keys) {
      await execute(
        'INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        settingKey(key),
        enabled ? '1' : '0',
      );
    }
    await this.refresh();
  },
};

export const isEnabled = (key: FeatureKey): boolean => featuresRepository.flags()[key];

/** Chặn API khi chức năng đang tắt */
export function requireFeature(key: FeatureKey): RequestHandler {
  return (_req, _res, next) => {
    if (!isEnabled(key)) notFound(`Chức năng "${FEATURES[key].name}" chưa được mở`);
    next();
  };
}

/** /api/admin/features */
export const adminFeaturesRouter = Router();

adminFeaturesRouter.get('/features', (_req, res) => {
  res.json(featuresRepository.list());
});

adminFeaturesRouter.put('/features', async (req, res) => {
  const { keys, enabled } = parse(
    z.object({
      keys: z.array(z.enum(FEATURE_KEYS as [FeatureKey, ...FeatureKey[]])).min(1),
      enabled: z.boolean(),
    }),
    req.body,
  );
  await featuresRepository.set(keys, enabled);
  res.json(featuresRepository.list());
});
