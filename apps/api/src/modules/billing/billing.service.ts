/** Gói dịch vụ, đẩy top và hoá đơn dịch vụ của tổ chức chủ sân */
import type {
  AdminRevenue,
  BillingOverview,
  FeatureKey,
  Invoice,
  Organization,
  PlanCode,
  RevenueSource,
} from '@sango/shared';
import { queryAll, transaction } from '../../db/connection.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { formatMoney } from '../../lib/format.js';
import { addDays, todayVN } from '../../lib/time.js';
import { z } from '../../lib/validation.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { organizationsRepository } from '../organizations/organizations.repository.js';
import { settingsRepository } from '../settings/settings.repository.js';
import { venuesRepository } from '../venues/venues.repository.js';
import { billingRepository } from './billing.repository.js';
import { BOOSTS, PLANS, PREPAY_DISCOUNTS, boostPrice, effectivePlan, planPrice } from './billing.catalog.js';
import { adsService } from '../ads/ads.service.js';
import { coachesService } from '../coaches/coaches.js';
import { corporateService } from '../corporate/corporate.js';
import { isEnabled } from '../features/features.js';
import { membershipService } from '../membership/membership.js';
import { tournamentsService } from '../tournaments/tournaments.js';

export const createInvoiceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('plan'),
    plan: z.enum(['pro', 'business']),
    months: z.coerce
      .number()
      .int()
      .refine((m) => String(m) in PREPAY_DISCOUNTS, 'Số tháng không hợp lệ'),
  }),
  z.object({ kind: z.literal('boost'), boost: z.string(), venue_id: z.coerce.number().int().positive() }),
]);
export type CreateInvoiceBody = z.infer<typeof createInvoiceSchema>;

async function loadOrg(orgId: number): Promise<Organization> {
  return (await organizationsRepository.findById(orgId)) ?? notFound('Không tìm thấy tổ chức');
}

/** Gói đang hiệu lực của tổ chức */
export async function planOf(orgId: number): Promise<PlanCode> {
  const org = await organizationsRepository.findById(orgId);
  return org ? effectivePlan(org) : 'free';
}

/** % hoa hồng áp dụng cho đơn online của tổ chức */
export async function commissionRateFor(orgId: number): Promise<number> {
  return PLANS[await planOf(orgId)].commission_rate ?? settingsRepository.get().commission_rate;
}

/** Ngày hết hạn mới: cộng dồn nếu đang còn hạn */
function extend(current: string | null, days: number): string {
  const today = todayVN();
  const base = current && current >= today ? current : today;
  return addDays(base, days);
}

async function applyPaid(invoice: Invoice): Promise<string> {
  if (invoice.kind === 'plan') {
    const org = await loadOrg(invoice.organization_id);
    const plan = invoice.item as PlanCode;
    // đổi gói khác thì tính lại từ hôm nay, cùng gói thì cộng dồn
    const current = effectivePlan(org) === plan ? org.plan_expires_at : null;
    const until = extend(current, invoice.days);
    await billingRepository.setPlan(org.id, plan, until);
    return `Gói ${PLANS[plan].name} đã kích hoạt đến ${until}.`;
  }
  const venue =
    (await venuesRepository.findById(invoice.venue_id ?? 0)) ?? notFound('Không tìm thấy cụm sân');
  const until = extend(venue.featured_until, invoice.days);
  await billingRepository.setFeatured(venue.id, until);
  return `${venue.name} được đẩy lên nổi bật đến ${until}.`;
}

export const billingService = {
  async overview(orgId: number): Promise<BillingOverview> {
    const org = await loadOrg(orgId);
    const plan = effectivePlan(org);
    return {
      plan,
      plan_expires_at: plan === 'free' ? null : org.plan_expires_at,
      commission_rate: await commissionRateFor(orgId),
      member_count: (await organizationsRepository.counts(orgId)).member_count,
      plans: Object.values(PLANS),
      boosts: BOOSTS.map((b) => ({ ...b, price: boostPrice(b, plan) })),
      prepay_discounts: PREPAY_DISCOUNTS,
      venues: (await venuesRepository.listByOrg(orgId)).map((v) => ({
        venue_id: v.id,
        name: v.name,
        featured_until: v.featured_until,
      })),
      invoices: await billingRepository.listByOrg(orgId),
      platform_bank: settingsRepository.get().platform_bank,
    };
  },

  async createInvoice(orgId: number, userId: number, body: CreateInvoiceBody): Promise<Invoice> {
    const org = await loadOrg(orgId);
    if (body.kind === 'plan') {
      const plan = PLANS[body.plan];
      return await billingRepository.insert(
        {
          organization_id: org.id,
          kind: 'plan',
          item: plan.code,
          description: `Gói ${plan.name} – ${String(body.months)} tháng`,
          venue_id: null,
          days: body.months * 30,
          amount: planPrice(plan.code, body.months),
        },
        userId,
      );
    }
    const boost = BOOSTS.find((b) => b.code === body.boost) ?? badRequest('Gói đẩy top không hợp lệ');
    const venue = await venuesRepository.findById(body.venue_id);
    if (venue?.organization_id !== org.id) return notFound('Không tìm thấy cụm sân');
    if (venue.status !== 'active') badRequest('Cụm sân cần được duyệt trước khi đẩy top');
    if (await billingRepository.hasPendingBoost(venue.id)) {
      badRequest('Cụm sân này đã có hoá đơn đẩy top chờ thanh toán');
    }
    return await billingRepository.insert(
      {
        organization_id: org.id,
        kind: 'boost',
        item: boost.code,
        description: `${boost.name} – ${venue.name}`,
        venue_id: venue.id,
        days: boost.days,
        amount: boostPrice(boost, effectivePlan(org)),
      },
      userId,
    );
  },

  async cancelInvoice(orgId: number | null, invoiceId: number): Promise<void> {
    const invoice = await billingRepository.findById(invoiceId);
    if (!invoice || (orgId !== null && invoice.organization_id !== orgId))
      return notFound('Không tìm thấy hoá đơn');
    if (invoice.status !== 'pending') badRequest('Chỉ huỷ được hoá đơn chờ thanh toán');
    await billingRepository.setStatus(invoice.id, 'cancelled');
  },

  /** Admin xác nhận đã nhận chuyển khoản → kích hoạt dịch vụ */
  async markPaid(invoiceId: number): Promise<void> {
    const invoice = (await billingRepository.findById(invoiceId)) ?? notFound('Không tìm thấy hoá đơn');
    if (invoice.status !== 'pending') badRequest('Hoá đơn không ở trạng thái chờ thanh toán');
    const message = await transaction(async () => {
      await billingRepository.setStatus(invoice.id, 'paid');
      return await applyPaid(invoice);
    });
    for (const userId of await organizationsRepository.memberIds(invoice.organization_id, ['owner'])) {
      await notificationsService.notify(
        userId,
        '💳 Đã nhận thanh toán',
        `Hoá đơn ${invoice.code} (${formatMoney(invoice.amount)}). ${message}`,
        '/owner/billing',
      );
    }
  },

  /** Admin đặt gói trực tiếp (tặng gói dùng thử, xử lý ngoại lệ) */
  async setPlan(orgId: number, plan: PlanCode, expiresAt: string | null): Promise<void> {
    await loadOrg(orgId);
    await billingRepository.setPlan(orgId, plan, plan === 'free' ? null : expiresAt);
  },

  async revenue(month: string): Promise<AdminRevenue> {
    const fees = await queryAll<{ d: string; commission: number; service_fee: number; addons: number }>(
      `SELECT date AS d, SUM(commission - addon_commission) AS commission, SUM(service_fee) AS service_fee,
         SUM(addon_commission) AS addons FROM bookings
       WHERE source = 'online' AND status IN ('confirmed','completed') AND substr(date,1,7) = ?
       GROUP BY date ORDER BY date`,
      month,
    );
    const services = await billingRepository.paidByDay(month);
    const ads = await adsService.revenueByDay(month);
    const extra = {
      ads,
      membership: await membershipService.revenueByDay(month),
      tournaments: await tournamentsService.revenueByDay(month),
      coaches: await coachesService.revenueByDay(month),
      corporate: await corporateService.revenueByDay(month),
    };
    for (const byDay of Object.values(extra)) {
      for (const [d, amount] of Object.entries(byDay)) services[d] = (services[d] ?? 0) + amount;
    }
    const total = (byDay: Record<string, number>): number => Object.values(byDay).reduce((s, x) => s + x, 0);
    const byKind = await billingRepository.paidByKind(month);
    const dates = [...new Set([...fees.map((f) => f.d), ...Object.keys(services)])].sort();
    const days = dates.map((date) => {
      const f = fees.find((x) => x.d === date);
      return {
        date,
        commission: (f?.commission ?? 0) + (f?.addons ?? 0),
        service_fee: f?.service_fee ?? 0,
        services: services[date] ?? 0,
      };
    });
    const sum = (key: 'commission' | 'service_fee' | 'addons'): number =>
      fees.reduce((s, f) => s + f[key], 0);
    const sources: AdminRevenue['sources'] = [
      { key: 'commission', label: 'Hoa hồng đơn online', amount: sum('commission') },
      { key: 'service_fee', label: 'Phí tiện ích người chơi', amount: sum('service_fee') },
      { key: 'plan', label: 'Gói thuê bao chủ sân', amount: byKind.plan ?? 0 },
      { key: 'boost', label: 'Đẩy top sân', amount: byKind.boost ?? 0 },
      { key: 'ads', label: 'Banner nhãn hàng', amount: total(ads) },
    ];
    // nguồn thu giai đoạn 2–3: chỉ hiện khi đang bật hoặc đã có doanh thu
    const optional: [RevenueSource, FeatureKey][] = [
      [{ key: 'addons', label: 'Bán thêm khi đặt sân', amount: sum('addons') }, 'upsell'],
      [{ key: 'membership', label: 'Hội viên SanGo+', amount: total(extra.membership) }, 'membership'],
      [{ key: 'tournaments', label: 'Giải đấu', amount: total(extra.tournaments) }, 'tournaments'],
      [{ key: 'coaches', label: 'Huấn luyện viên', amount: total(extra.coaches) }, 'coaches'],
      [{ key: 'corporate', label: 'Gói doanh nghiệp', amount: total(extra.corporate) }, 'corporate'],
    ];
    for (const [source, feature] of optional)
      if (source.amount > 0 || isEnabled(feature)) sources.push(source);
    const plans: Record<PlanCode, number> = { free: 0, pro: 0, business: 0 };
    for (const org of await organizationsRepository.listAll()) plans[effectivePlan(org)]++;
    return {
      month,
      total: sources.reduce((s, x) => s + x.amount, 0),
      sources,
      days,
      plans,
      pending: await billingRepository.list('pending'),
      recent: (await billingRepository.list(undefined, 30)).filter((i) => i.status !== 'pending'),
    };
  },
};
