/** Gói doanh nghiệp (B2B): công ty nạp tiền, nhân viên dùng để trả tiền sân */
import type {
  CorporateAccount,
  CorporateDetail,
  CorporateMember,
  CorporateTopup,
  MyCorporate,
} from '@sango/shared';
import { Router } from 'express';
import { execute, queryAll, queryOne, transaction } from '../../db/connection.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { formatMoney } from '../../lib/format.js';
import { idSchema, parse, phoneSchema, textSchema, z } from '../../lib/validation.js';
import { isEnabled, requireFeature } from '../features/features.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { settingsRepository } from '../settings/settings.repository.js';
import { usersRepository } from '../users/users.repository.js';

const ACCOUNT_SQL = `SELECT a.*,
  (SELECT COUNT(*) FROM corporate_members m WHERE m.account_id = a.id) AS member_count,
  (SELECT COALESCE(SUM(b.total + b.service_fee - b.refund_amount), 0) FROM bookings b
     WHERE b.corporate_id = a.id AND b.status != 'cancelled') AS spent
  FROM corporate_accounts a`;

const accountSchema = z.object({
  name: z.string().trim().min(2, 'Tên doanh nghiệp quá ngắn').max(120),
  tax_code: textSchema(20),
  contact_name: textSchema(80),
  contact_phone: z.union([phoneSchema, z.literal('')]).default(''),
  email: z.union([z.email('Email không hợp lệ'), z.literal('')]).default(''),
  status: z.enum(['active', 'suspended']).default('active'),
});
const topupSchema = z.object({
  amount: z.coerce.number().int().min(100_000, 'Nạp tối thiểu 100.000đ').max(1_000_000_000),
  note: textSchema(200),
});

export const corporateRepository = {
  list: async (): Promise<CorporateAccount[]> =>
    await queryAll<CorporateAccount>(`${ACCOUNT_SQL} ORDER BY a.id DESC`),

  findById: async (id: number): Promise<CorporateAccount | undefined> =>
    await queryOne<CorporateAccount>(`${ACCOUNT_SQL} WHERE a.id = ?`, id),

  members: async (id: number): Promise<CorporateMember[]> =>
    await queryAll<CorporateMember>(
      `SELECT u.id AS user_id, u.name, u.phone FROM corporate_members m JOIN users u ON u.id = m.user_id
       WHERE m.account_id = ? ORDER BY u.name`,
      id,
    ),

  topups: async (id: number): Promise<CorporateTopup[]> =>
    await queryAll<CorporateTopup>(
      'SELECT * FROM corporate_topups WHERE account_id = ? ORDER BY id DESC',
      id,
    ),

  /** Tài khoản doanh nghiệp đang hoạt động của người dùng */
  forUser: async (userId: number): Promise<MyCorporate | null> =>
    (await queryOne<MyCorporate>(
      `SELECT a.id, a.name, a.credit FROM corporate_members m JOIN corporate_accounts a ON a.id = m.account_id
       WHERE m.user_id = ? AND a.status = 'active'`,
      userId,
    )) ?? null,

  async adjustCredit(id: number, delta: number): Promise<void> {
    await execute('UPDATE corporate_accounts SET credit = credit + ? WHERE id = ?', delta, id);
  },
};

export const corporateService = {
  async myAccount(userId: number): Promise<MyCorporate | null> {
    return isEnabled('corporate') ? await corporateRepository.forUser(userId) : null;
  },

  /** Trừ tiền khi đặt sân (trong transaction của đơn) */
  async charge(userId: number, amount: number): Promise<number> {
    const account = await this.myAccount(userId);
    if (!account) badRequest('Bạn không thuộc tài khoản doanh nghiệp nào đang hoạt động');
    if (account.credit < amount) {
      badRequest(`Tài khoản ${account.name} chỉ còn ${formatMoney(account.credit)}, không đủ thanh toán`);
    }
    await corporateRepository.adjustCredit(account.id, -amount);
    return account.id;
  },

  async refund(accountId: number, amount: number): Promise<void> {
    if (amount > 0) await corporateRepository.adjustCredit(accountId, amount);
  },

  async detail(id: number): Promise<CorporateDetail> {
    const account = (await corporateRepository.findById(id)) ?? notFound('Không tìm thấy doanh nghiệp');
    return {
      ...account,
      members: await corporateRepository.members(id),
      topups: await corporateRepository.topups(id),
    };
  },

  /** Phí quản lý theo ngày (doanh thu sàn) */
  async revenueByDay(month: string): Promise<Record<string, number>> {
    const rows = await queryAll<{ d: string; fee: number }>(
      `SELECT date(created_at, '+7 hours') AS d, SUM(fee) AS fee FROM corporate_topups
       WHERE substr(date(created_at, '+7 hours'), 1, 7) = ? GROUP BY d`,
      month,
    );
    return Object.fromEntries(rows.map((r) => [r.d, r.fee]));
  },
};

/** /api/admin/corporate */
export const adminCorporateRouter = Router();
adminCorporateRouter.use('/corporate', requireFeature('corporate'));

adminCorporateRouter.get('/corporate', async (_req, res) => {
  res.json(await corporateRepository.list());
});

adminCorporateRouter.get('/corporate/:id', async (req, res) => {
  res.json(await corporateService.detail(parse(idSchema, req.params.id)));
});

adminCorporateRouter.post('/corporate', async (req, res) => {
  const a = parse(accountSchema, req.body);
  const id = (
    await execute(
      `INSERT INTO corporate_accounts(name, tax_code, contact_name, contact_phone, email, status)
     VALUES (?,?,?,?,?,?)`,
      a.name,
      a.tax_code,
      a.contact_name,
      a.contact_phone,
      a.email,
      a.status,
    )
  ).lastId;
  res.json({ id });
});

adminCorporateRouter.put('/corporate/:id', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const a = parse(accountSchema, req.body);
  await execute(
    `UPDATE corporate_accounts SET name=?, tax_code=?, contact_name=?, contact_phone=?, email=?, status=?
     WHERE id = ?`,
    a.name,
    a.tax_code,
    a.contact_name,
    a.contact_phone,
    a.email,
    a.status,
    id,
  );
  res.json({ ok: true });
});

/** Doanh nghiệp chuyển khoản → admin ghi nhận nạp tiền (trừ phí quản lý) */
adminCorporateRouter.post('/corporate/:id/topups', async (req, res) => {
  const account = await corporateService.detail(parse(idSchema, req.params.id));
  const { amount, note } = parse(topupSchema, req.body);
  const fee = Math.round((amount * settingsRepository.get().corporate_fee_rate) / 100);
  await transaction(async () => {
    await execute(
      'INSERT INTO corporate_topups(account_id, amount, fee, note) VALUES (?,?,?,?)',
      account.id,
      amount,
      fee,
      note,
    );
    await corporateRepository.adjustCredit(account.id, amount - fee);
  });
  res.json({ ok: true, credit: amount - fee });
});

adminCorporateRouter.post('/corporate/:id/members', async (req, res) => {
  const account = await corporateService.detail(parse(idSchema, req.params.id));
  const { phone } = parse(z.object({ phone: phoneSchema }), req.body);
  const user = await usersRepository.findByPhone(phone);
  if (!user) badRequest('Số điện thoại chưa có tài khoản SanGo');
  if (
    (await corporateRepository.forUser(user.id)) ||
    (await queryOne('SELECT 1 FROM corporate_members WHERE user_id = ?', user.id))
  ) {
    badRequest('Người này đã thuộc một tài khoản doanh nghiệp');
  }
  await execute('INSERT INTO corporate_members(account_id, user_id) VALUES (?,?)', account.id, user.id);
  await notificationsService.notify(
    user.id,
    `🏢 Bạn được thêm vào tài khoản ${account.name}`,
    'Khi đặt sân, chọn thanh toán "Tài khoản doanh nghiệp" để công ty trả tiền.',
    '/account',
  );
  res.json({ ok: true });
});

adminCorporateRouter.delete('/corporate/:id/members/:userId', async (req, res) => {
  await execute(
    'DELETE FROM corporate_members WHERE account_id = ? AND user_id = ?',
    parse(idSchema, req.params.id),
    parse(idSchema, req.params.userId),
  );
  res.json({ ok: true });
});
