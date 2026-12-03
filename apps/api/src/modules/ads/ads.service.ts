import type { AdInput, AdPlacement, PublicAd } from '@sango/shared';
import { badRequest, notFound } from '../../lib/errors.js';
import { addDays, todayVN } from '../../lib/time.js';
import { dateSchema, moneySchema, parse, textSchema, z } from '../../lib/validation.js';
import { adsRepository } from './ads.repository.js';

export const PLACEMENTS: AdPlacement[] = ['home', 'booking_success'];

const adSchema = z.object({
  advertiser: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(80),
  body: textSchema(160),
  cta: z.string().trim().min(1).max(24).default('Xem ngay'),
  url: z
    .string()
    .trim()
    .pipe(z.url('Đường dẫn không hợp lệ'))
    .refine((u) => /^https?:\/\//i.test(u), 'Chỉ nhận đường dẫn http/https'),
  placement: z.enum(PLACEMENTS),
  sport: z
    .string()
    .trim()
    .max(30)
    .nullish()
    .transform((s) => (s?.length ? s : null)),
  starts_on: dateSchema,
  ends_on: dateSchema,
  price: moneySchema,
  active: z.boolean().default(true),
});

const dayCount = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;

function validInput(body: unknown): AdInput {
  const input = parse(adSchema, body);
  if (input.ends_on < input.starts_on) badRequest('Ngày kết thúc phải sau ngày bắt đầu');
  return input;
}

export const adsService = {
  create: async (body: unknown): Promise<number> => await adsRepository.create(validInput(body)),

  async update(id: number, body: unknown): Promise<void> {
    if (!(await adsRepository.findById(id))) notFound('Không tìm thấy banner');
    await adsRepository.update(id, validInput(body));
  },

  /** Chọn ngẫu nhiên 1 banner đang chạy và tính 1 lượt hiển thị */
  async serve(placement: AdPlacement, sport: string | undefined): Promise<PublicAd | null> {
    const ads = await adsRepository.running(placement, todayVN(), sport);
    const targeted = ads.filter((a) => a.sport !== null);
    const pool = targeted.length ? targeted : ads;
    const ad = pool[Math.floor(Math.random() * pool.length)];
    if (!ad) return null;
    await adsRepository.track(ad.id, 'impressions');
    return { id: ad.id, advertiser: ad.advertiser, title: ad.title, body: ad.body, cta: ad.cta };
  },

  /** Tính 1 lượt bấm, trả về đường dẫn của nhãn hàng */
  async click(id: number): Promise<string> {
    const ad = await adsRepository.findById(id);
    if (!ad) notFound('Không tìm thấy banner');
    await adsRepository.track(id, 'clicks');
    return ad.url;
  },

  /** Doanh thu banner theo ngày trong tháng: giá hợp đồng chia đều cho số ngày chạy */
  async revenueByDay(month: string): Promise<Record<string, number>> {
    const from = `${month}-01`;
    const to = addDays(`${addDays(from, 32).slice(0, 7)}-01`, -1);
    const days: Record<string, number> = {};
    for (const ad of await adsRepository.overlapping(from, to)) {
      const perDay = ad.price / dayCount(ad.starts_on, ad.ends_on);
      for (let d = ad.starts_on < from ? from : ad.starts_on; d <= ad.ends_on && d <= to; d = addDays(d, 1)) {
        days[d] = (days[d] ?? 0) + perDay;
      }
    }
    for (const d of Object.keys(days)) days[d] = Math.round(days[d] ?? 0);
    return days;
  },
};
