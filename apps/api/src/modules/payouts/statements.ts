/** Tự động đối soát: chốt bảng đối soát tháng trước cho từng tổ chức, admin đánh dấu đã chuyển tiền */
import type { PayoutStatement } from '@sango/shared';
import { Router } from 'express';
import { execute, queryAll, queryOne, transaction } from '../../db/connection.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { formatMoney } from '../../lib/format.js';
import { addDays, currentMonth, todayVN } from '../../lib/time.js';
import { idSchema, monthSchema, optional, parse, z } from '../../lib/validation.js';
import { adminStatsService } from '../admin/admin-stats.service.js';
import { isEnabled, requireFeature } from '../features/features.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { organizationsRepository } from '../organizations/organizations.repository.js';
import { currentOrg, requirePerm } from '../owner/org-context.js';

const LIST_SQL = `SELECT s.*, o.name AS org_name, o.bank_info FROM payout_statements s
  JOIN organizations o ON o.id = s.organization_id`;

/** Tháng liền trước (YYYY-MM) */
export const previousMonth = (): string => addDays(`${currentMonth()}-01`, -1).slice(0, 7);

export const statementsService = {
  /** Chốt kỳ: tạo bảng đối soát cho các tổ chức chưa có (idempotent) */
  async close(month: string): Promise<number> {
    if (month >= currentMonth()) badRequest('Chỉ chốt được tháng đã kết thúc');
    const rows = (await adminStatsService.payouts(month)).rows;
    let created = 0;
    await transaction(async () => {
      for (const r of rows) {
        const result = await execute(
          `INSERT INTO payout_statements(organization_id, month, bookings, gmv, collected, commission,
            service_fee, payout) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`,
          r.id,
          month,
          r.bookings,
          r.gmv,
          r.collected,
          r.commission,
          r.service_fee,
          r.payout,
        );
        created += result.changes;
        if (result.changes) {
          for (const userId of await organizationsRepository.memberIds(r.id, ['owner'])) {
            await notificationsService.notify(
              userId,
              `📑 Đã chốt đối soát tháng ${month}`,
              r.payout >= 0
                ? `SanGo sẽ chuyển ${formatMoney(r.payout)} vào tài khoản của bạn.`
                : `Bạn cần chuyển ${formatMoney(-r.payout)} phí sàn cho SanGo.`,
              '/payouts',
            );
          }
        }
      }
    });
    return created;
  },

  async markPaid(id: number): Promise<void> {
    const s =
      (await queryOne<PayoutStatement>(`${LIST_SQL} WHERE s.id = ?`, id)) ??
      notFound('Không tìm thấy bảng đối soát');
    if (s.status === 'paid') badRequest('Bảng đối soát đã được thanh toán');
    await execute("UPDATE payout_statements SET status = 'paid', paid_at = datetime('now') WHERE id = ?", id);
    for (const userId of await organizationsRepository.memberIds(s.organization_id, ['owner'])) {
      await notificationsService.notify(
        userId,
        `💸 Đã hoàn tất đối soát tháng ${s.month}`,
        `Số tiền ${formatMoney(Math.abs(s.payout))} đã được ghi nhận.`,
        '/payouts',
      );
    }
  },
};

/** Job: từ ngày 1 hằng tháng tự chốt tháng trước (khi chức năng đang bật) */
export async function runAutoPayouts(): Promise<void> {
  if (!isEnabled('auto_payouts')) return;
  const month = previousMonth();
  const done = await queryOne('SELECT 1 FROM payout_statements WHERE month = ?', month);
  if (!done && todayVN() >= `${currentMonth()}-01`) await statementsService.close(month);
}

export const adminStatementsRouter = Router();
adminStatementsRouter.use('/payout-statements', requireFeature('auto_payouts'));

adminStatementsRouter.get('/payout-statements', async (req, res) => {
  const month = parse(optional(monthSchema), req.query.month) ?? previousMonth();
  res.json(await queryAll<PayoutStatement>(`${LIST_SQL} WHERE s.month = ? ORDER BY s.payout DESC`, month));
});

adminStatementsRouter.post('/payout-statements/close', async (req, res) => {
  const { month } = parse(z.object({ month: monthSchema }), req.body);
  res.json({ ok: true, created: await statementsService.close(month) });
});

adminStatementsRouter.post('/payout-statements/:id/paid', async (req, res) => {
  await statementsService.markPaid(parse(idSchema, req.params.id));
  res.json({ ok: true });
});

export const ownerStatementsRouter = Router();
ownerStatementsRouter.use('/payout-statements', requireFeature('auto_payouts'), requirePerm('payouts'));

ownerStatementsRouter.get('/payout-statements', async (req, res) => {
  res.json(
    await queryAll<PayoutStatement>(
      `${LIST_SQL} WHERE s.organization_id = ? ORDER BY s.month DESC LIMIT 24`,
      currentOrg(req).org.id,
    ),
  );
});
