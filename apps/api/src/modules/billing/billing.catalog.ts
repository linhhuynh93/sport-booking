/** Bảng giá dịch vụ sàn bán cho chủ sân – xem docs/KIEM_TIEN.md */
import type { BoostPackage, Organization, PlanCode, PlanInfo } from '@sango/shared';
import { todayVN } from '../../lib/time.js';

export const PLANS: Record<PlanCode, PlanInfo> = {
  free: {
    code: 'free',
    name: 'Miễn phí',
    price: 0,
    commission_rate: null,
    max_members: 3,
    subdomain: false,
    custom_domain: false,
    boost_discount: 0,
    highlights: [
      'Nhận đặt sân online',
      'Lịch sân, khách vãng lai, thống kê',
      'Trang tổ chức /o/ten-cua-ban',
      'Tối đa 3 thành viên',
    ],
  },
  pro: {
    code: 'pro',
    name: 'Pro',
    price: 299_000,
    commission_rate: 7,
    max_members: 15,
    subdomain: true,
    custom_domain: false,
    boost_discount: 10,
    highlights: [
      'Hoa hồng chỉ 7%',
      'Website riêng ten-cua-ban.sango.vn',
      'Tối đa 15 thành viên',
      'Giảm 10% gói đẩy top',
    ],
  },
  business: {
    code: 'business',
    name: 'Doanh nghiệp',
    price: 799_000,
    commission_rate: 5,
    max_members: null,
    subdomain: true,
    custom_domain: true,
    boost_discount: 20,
    highlights: [
      'Hoa hồng chỉ 5%',
      'Website với tên miền riêng',
      'Không giới hạn thành viên',
      'Giảm 20% gói đẩy top',
    ],
  },
};

export const BOOSTS: BoostPackage[] = [
  { code: 'boost7', name: 'Nổi bật 7 ngày', days: 7, price: 99_000 },
  { code: 'boost30', name: 'Nổi bật 30 ngày', days: 30, price: 299_000 },
];

/** Trả trước nhiều tháng được giảm giá: số tháng → % */
export const PREPAY_DISCOUNTS: Record<string, number> = { 1: 0, 3: 0, 6: 10, 12: 20 };

/** Gói đang hiệu lực: hết hạn thì về Miễn phí */
export function effectivePlan(org: Pick<Organization, 'plan' | 'plan_expires_at'>): PlanCode {
  if (org.plan === 'free') return 'free';
  return org.plan_expires_at && org.plan_expires_at >= todayVN() ? org.plan : 'free';
}

export function planPrice(plan: PlanCode, months: number): number {
  const discount = PREPAY_DISCOUNTS[String(months)] ?? 0;
  return Math.round((PLANS[plan].price * months * (100 - discount)) / 100 / 1000) * 1000;
}

export function boostPrice(boost: BoostPackage, plan: PlanCode): number {
  return Math.round((boost.price * (100 - PLANS[plan].boost_discount)) / 100 / 1000) * 1000;
}
