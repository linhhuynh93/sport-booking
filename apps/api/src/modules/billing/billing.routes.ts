/** Gói dịch vụ: trang chủ sân (/api/owner/billing) và trang admin (/api/admin/revenue, /invoices) */
import { Router } from 'express';
import { currentMonth } from '../../lib/time.js';
import { dateSchema, idSchema, monthSchema, optional, parse, z } from '../../lib/validation.js';
import { currentUser } from '../../middleware/auth.js';
import { currentOrg, requirePerm } from '../owner/org-context.js';
import { billingRepository } from './billing.repository.js';
import { billingService, createInvoiceSchema } from './billing.service.js';

export const ownerBillingRouter = Router();

ownerBillingRouter.get('/billing', requirePerm('billing'), (req, res) => {
  res.json(billingService.overview(currentOrg(req).org.id));
});

ownerBillingRouter.post('/billing/invoices', requirePerm('billing'), (req, res) => {
  const body = parse(createInvoiceSchema, req.body);
  res.json(billingService.createInvoice(currentOrg(req).org.id, currentUser(req).id, body));
});

ownerBillingRouter.post('/billing/invoices/:id/cancel', requirePerm('billing'), (req, res) => {
  billingService.cancelInvoice(currentOrg(req).org.id, parse(idSchema, req.params.id));
  res.json({ ok: true });
});

export const adminBillingRouter = Router();

adminBillingRouter.get('/revenue', (req, res) => {
  const month = parse(optional(monthSchema), req.query.month) ?? currentMonth();
  res.json(billingService.revenue(month));
});

adminBillingRouter.get('/invoices', (req, res) => {
  const status = parse(optional(z.enum(['pending', 'paid', 'cancelled'])), req.query.status);
  res.json(billingRepository.list(status, 200));
});

adminBillingRouter.post('/invoices/:id/paid', (req, res) => {
  billingService.markPaid(parse(idSchema, req.params.id));
  res.json({ ok: true });
});

adminBillingRouter.post('/invoices/:id/cancel', (req, res) => {
  billingService.cancelInvoice(null, parse(idSchema, req.params.id));
  res.json({ ok: true });
});

adminBillingRouter.put('/orgs/:id/plan', (req, res) => {
  const { plan, expires_at } = parse(
    z.object({ plan: z.enum(['free', 'pro', 'business']), expires_at: z.union([dateSchema, z.null()]) }),
    req.body,
  );
  billingService.setPlan(parse(idSchema, req.params.id), plan, expires_at);
  res.json({ ok: true });
});
