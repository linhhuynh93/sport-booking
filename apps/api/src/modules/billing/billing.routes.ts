/** Gói dịch vụ: trang chủ sân (/api/owner/billing) và trang admin (/api/admin/revenue, /invoices) */
import { Router } from 'express';
import { currentMonth } from '../../lib/time.js';
import { dateSchema, idSchema, monthSchema, optional, parse, z } from '../../lib/validation.js';
import { currentUser } from '../../middleware/auth.js';
import { currentOrg, requirePerm } from '../owner/org-context.js';
import { billingRepository } from './billing.repository.js';
import { billingService, createInvoiceSchema } from './billing.service.js';

export const ownerBillingRouter = Router();

ownerBillingRouter.get('/billing', requirePerm('billing'), async (req, res) => {
  res.json(await billingService.overview(currentOrg(req).org.id));
});

ownerBillingRouter.post('/billing/invoices', requirePerm('billing'), async (req, res) => {
  const body = parse(createInvoiceSchema, req.body);
  res.json(await billingService.createInvoice(currentOrg(req).org.id, currentUser(req).id, body));
});

ownerBillingRouter.post('/billing/invoices/:id/cancel', requirePerm('billing'), async (req, res) => {
  await billingService.cancelInvoice(currentOrg(req).org.id, parse(idSchema, req.params.id));
  res.json({ ok: true });
});

export const adminBillingRouter = Router();

adminBillingRouter.get('/revenue', async (req, res) => {
  const month = parse(optional(monthSchema), req.query.month) ?? currentMonth();
  res.json(await billingService.revenue(month));
});

adminBillingRouter.get('/invoices', async (req, res) => {
  const status = parse(optional(z.enum(['pending', 'paid', 'cancelled'])), req.query.status);
  res.json(await billingRepository.list(status, 200));
});

adminBillingRouter.post('/invoices/:id/paid', async (req, res) => {
  await billingService.markPaid(parse(idSchema, req.params.id));
  res.json({ ok: true });
});

adminBillingRouter.post('/invoices/:id/cancel', async (req, res) => {
  await billingService.cancelInvoice(null, parse(idSchema, req.params.id));
  res.json({ ok: true });
});

adminBillingRouter.put('/orgs/:id/plan', async (req, res) => {
  const { plan, expires_at } = parse(
    z.object({ plan: z.enum(['free', 'pro', 'business']), expires_at: z.union([dateSchema, z.null()]) }),
    req.body,
  );
  await billingService.setPlan(parse(idSchema, req.params.id), plan, expires_at);
  res.json({ ok: true });
});
