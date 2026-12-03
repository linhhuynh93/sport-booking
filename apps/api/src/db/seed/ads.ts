/** Banner nhãn hàng mẫu (thương hiệu hư cấu) */
import { execute } from '../connection.js';
import { addDays } from '../../lib/time.js';

export async function seedAds(today: string): Promise<void> {
  const ads = [
    {
      advertiser: 'Hydra+',
      title: 'Nước điện giải Hydra+ – bù khoáng sau mỗi trận',
      body: 'Giảm 15% khi mua thùng 24 chai. Giao trong 2 giờ ở TP.HCM.',
      cta: 'Nhận ưu đãi',
      url: 'https://example.com/hydra',
      placement: 'home',
      sport: null,
      start: -10,
      end: 20,
      price: 6_000_000,
      impressions: 18_420,
      clicks: 386,
    },
    {
      advertiser: 'Smash Pro',
      title: 'Vợt cầu lông Smash Pro mới – đánh thử miễn phí',
      body: 'Mang mã SANGO đến cửa hàng để mượn vợt đánh thử 1 buổi.',
      cta: 'Xem vợt',
      url: 'https://example.com/smash',
      placement: 'home',
      sport: 'badminton',
      start: -3,
      end: 27,
      price: 4_500_000,
      impressions: 5_230,
      clicks: 171,
    },
    {
      advertiser: 'An Tâm Sport',
      title: 'Bảo hiểm chấn thương thể thao chỉ 39.000đ/tháng',
      body: 'Chi trả đến 20 triệu cho mỗi lần chấn thương khi chơi thể thao.',
      cta: 'Tìm hiểu',
      url: 'https://example.com/antam',
      placement: 'booking_success',
      sport: null,
      start: -15,
      end: 15,
      price: 5_000_000,
      impressions: 2_960,
      clicks: 142,
    },
  ];
  for (const a of ads) {
    await execute(
      `INSERT INTO ads(advertiser, title, body, cta, url, placement, sport, starts_on, ends_on, price, impressions, clicks)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      a.advertiser,
      a.title,
      a.body,
      a.cta,
      a.url,
      a.placement,
      a.sport,
      addDays(today, a.start),
      addDays(today, a.end),
      a.price,
      a.impressions,
      a.clicks,
    );
  }
}
