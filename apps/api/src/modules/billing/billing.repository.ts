import type { Invoice, InvoiceStatus, PlanCode } from '@sango/shared';
import { execute, queryAll, queryOne } from '../../db/connection.js';

export type NewInvoice = Pick<
  Invoice,
  'organization_id' | 'kind' | 'item' | 'description' | 'venue_id' | 'days' | 'amount'
>;

const SELECT_INVOICE = `SELECT i.*, o.name AS org_name FROM invoices i JOIN organizations o ON o.id = i.organization_id`;

export const billingRepository = {
  findById: async (id: number): Promise<Invoice | undefined> =>
    await queryOne<Invoice>(`${SELECT_INVOICE} WHERE i.id = ?`, id),

  listByOrg: async (orgId: number): Promise<Invoice[]> =>
    await queryAll<Invoice>(
      `${SELECT_INVOICE} WHERE i.organization_id = ? ORDER BY i.id DESC LIMIT 50`,
      orgId,
    ),

  list: async (status: InvoiceStatus | undefined, limit = 100): Promise<Invoice[]> =>
    status
      ? await queryAll<Invoice>(
          `${SELECT_INVOICE} WHERE i.status = ? ORDER BY i.id DESC LIMIT ?`,
          status,
          limit,
        )
      : await queryAll<Invoice>(`${SELECT_INVOICE} ORDER BY i.id DESC LIMIT ?`, limit),

  async insert(invoice: NewInvoice, createdBy: number | null): Promise<Invoice> {
    const id = (
      await execute(
        `INSERT INTO invoices(code, organization_id, kind, item, description, venue_id, days, amount, created_by)
       VALUES (?,?,?,?,?,?,?,?,?)`,
        '',
        invoice.organization_id,
        invoice.kind,
        invoice.item,
        invoice.description,
        invoice.venue_id,
        invoice.days,
        invoice.amount,
        createdBy,
      )
    ).lastId;
    // mã hoá đơn = nội dung chuyển khoản, dễ đọc và duy nhất
    await execute('UPDATE invoices SET code = ? WHERE id = ?', `HD${String(100000 + id)}`, id);
    const created = await billingRepository.findById(id);
    if (!created) throw new Error('Không tạo được hoá đơn');
    return created;
  },

  async setStatus(id: number, status: InvoiceStatus): Promise<void> {
    await execute(
      `UPDATE invoices SET status = ?, paid_at = CASE WHEN ? = 'paid' THEN datetime('now') ELSE paid_at END WHERE id = ?`,
      status,
      status,
      id,
    );
  },

  hasPendingBoost: async (venueId: number): Promise<boolean> =>
    !!(await queryOne(
      `SELECT 1 FROM invoices WHERE venue_id = ? AND kind = 'boost' AND status = 'pending'`,
      venueId,
    )),

  async setPlan(orgId: number, plan: PlanCode, expiresAt: string | null): Promise<void> {
    await execute(
      'UPDATE organizations SET plan = ?, plan_expires_at = ? WHERE id = ?',
      plan,
      expiresAt,
      orgId,
    );
  },

  async setFeatured(venueId: number, until: string | null): Promise<void> {
    await execute('UPDATE venues SET featured_until = ? WHERE id = ?', until, venueId);
  },

  /** Doanh thu dịch vụ đã thu theo loại trong tháng (theo ngày thanh toán) */
  paidByKind: async (month: string): Promise<Record<string, number>> =>
    Object.fromEntries(
      (
        await queryAll<{ kind: string; amount: number }>(
          `SELECT kind, SUM(amount) AS amount FROM invoices
         WHERE status = 'paid' AND substr(paid_at,1,7) = ? GROUP BY kind`,
          month,
        )
      ).map((r) => [r.kind, r.amount]),
    ),

  paidByDay: async (month: string): Promise<Record<string, number>> =>
    Object.fromEntries(
      (
        await queryAll<{ d: string; amount: number }>(
          `SELECT substr(paid_at,1,10) AS d, SUM(amount) AS amount FROM invoices
         WHERE status = 'paid' AND substr(paid_at,1,7) = ? GROUP BY d`,
          month,
        )
      ).map((r) => [r.d, r.amount]),
    ),
};
