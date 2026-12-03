import { Router } from 'express';
import { ownerBillingRouter } from '../billing/billing.routes.js';
import { ownerAddonsRouter } from '../addons/addons.js';
import { ownerStatementsRouter } from '../payouts/statements.js';
import { ownerTournamentsRouter } from '../tournaments/tournaments.js';
import { requireAuth } from '../../middleware/auth.js';
import { ownerBookingsRouter } from './owner-bookings.routes.js';
import { ownerInsightsRouter } from './owner-insights.routes.js';
import { ownerOrgRouter, ownerOrgsRouter } from './owner-org.routes.js';
import { ownerVenuesRouter } from './owner-venues.routes.js';
import { orgContext } from './org-context.js';

/**
 * /api/owner/* – thành viên tổ chức chủ sân (và admin).
 * Quyền chi tiết theo vai trò trong tổ chức: xem docs/TO_CHUC.md
 */
export const ownerRouter = Router();
ownerRouter.use(requireAuth());
ownerRouter.use(ownerOrgsRouter);
ownerRouter.use(orgContext);
ownerRouter.use(ownerOrgRouter);
ownerRouter.use(ownerVenuesRouter);
ownerRouter.use(ownerBookingsRouter);
ownerRouter.use(ownerInsightsRouter);
ownerRouter.use(ownerBillingRouter);
ownerRouter.use(ownerAddonsRouter);
ownerRouter.use(ownerTournamentsRouter);
ownerRouter.use(ownerStatementsRouter);
