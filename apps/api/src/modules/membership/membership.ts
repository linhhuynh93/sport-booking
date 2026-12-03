/** Hội viên SanGo+ của người chơi: miễn phí tiện ích, đặt trước xa hơn */
import type { PlusOrder, PlusStatus } from '@sango/shared';
import crypto from 'node:crypto';
import { Router } from 'express';
import { execute, exists, queryAll, transaction } from '../../db/connection.js';
import { formatMoney } from '../../lib/format.js';
import { addDays, todayVN } from '../../lib/time.js';
import { parse, z } from '../../lib/validation.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { isEnabled, requireFeature } from '../features/features.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { settingsRepository } from '../settings/settings.repository.js';
import type { UserRow } from '../users/users.repository.js';

/** Số tháng được bán → số tháng phải trả (12 tháng tặng 2) */
export const PLUS_TERMS: Record<string, number> = { 1: 1, 3: 3, 12: 10 };

export const plusPrice = (months: number): number =>
  settingsRepository.get().plus_price * (PLUS_TERMS[String(months)] ?? months);

/** Người dùng đang là hội viên (và chức năng đang bật) */
export function isPlus(user: Pick<UserRow, 'plus_until'> | undefined): boolean {
  return !!user?.plus_until && user.plus_until >= todayVN() && isEnabled('membership');
}

/** Số ngày được đặt trước tối đa */
export function maxDaysAhead(user: Pick<UserRow, 'plus_until'> | undefined): number {
  const settings = settingsRepository.get();
  return isPlus(user) ? Math.max(settings.plus_days_ahead, settings.max_days_ahead) : settings.max_days_ahead;
}

function newCode(): string {
  for (;;) {
    const code = `PL${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    if (!exists('SELECT 1 FROM plus_orders WHERE code = ?', code)) return code;
  }
}

export const membershipService = {
  status(user: UserRow): PlusStatus {
    const settings = settingsRepository.get();
    return {
      active: isPlus(user),
      until: user.plus_until,
      price: settings.plus_price,
      days_ahead: Math.max(settings.plus_days_ahead, settings.max_days_ahead),
      standard_days_ahead: settings.max_days_ahead,
      service_fee: settings.service_fee,
      orders: queryAll<PlusOrder>(
        'SELECT * FROM plus_orders WHERE user_id = ? ORDER BY id DESC LIMIT 20',
        user.id,
      ),
    };
  },

  /** Thanh toán online (mô phỏng cổng thanh toán) → kích hoạt ngay */
  subscribe(user: UserRow, months: number): PlusStatus {
    const amount = plusPrice(months);
    const today = todayVN();
    const base = user.plus_until && user.plus_until >= today ? user.plus_until : today;
    const until = addDays(base, months * 30);
    transaction(() => {
      execute(
        'INSERT INTO plus_orders(code, user_id, months, amount) VALUES (?,?,?,?)',
        newCode(),
        user.id,
        months,
        amount,
      );
      execute('UPDATE users SET plus_until = ? WHERE id = ?', until, user.id);
    });
    notificationsService.notify(
      user.id,
      '⭐ Chào mừng bạn đến SanGo+',
      `Đã thanh toán ${formatMoney(amount)}. Hội viên đến ${until}: miễn phí tiện ích, đặt trước xa hơn.`,
      '/plus',
    );
    return this.status({ ...user, plus_until: until });
  },

  /** Doanh thu theo ngày trong tháng (YYYY-MM) */
  revenueByDay(month: string): Record<string, number> {
    const rows = queryAll<{ d: string; amount: number }>(
      `SELECT date(created_at, '+7 hours') AS d, SUM(amount) AS amount FROM plus_orders
       WHERE status = 'paid' AND substr(date(created_at, '+7 hours'), 1, 7) = ? GROUP BY d`,
      month,
    );
    return Object.fromEntries(rows.map((r) => [r.d, r.amount]));
  },
};

export const membershipRouter = Router();
membershipRouter.use(requireFeature('membership'), requireAuth());

membershipRouter.get('/', (req, res) => {
  res.json(membershipService.status(currentUser(req)));
});

membershipRouter.post('/subscribe', (req, res) => {
  const { months } = parse(
    z.object({
      months: z.coerce
        .number()
        .int()
        .refine((m) => String(m) in PLUS_TERMS, 'Gói không hợp lệ'),
    }),
    req.body,
  );
  res.json(membershipService.subscribe(currentUser(req), months));
});
