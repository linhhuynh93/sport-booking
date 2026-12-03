import { Router } from 'express';
import { adminAdsRouter } from '../ads/ads.routes.js';
import { adminAffiliateRouter } from '../affiliate/affiliate.js';
import { adminCorporateRouter } from '../corporate/corporate.js';
import { adminCoachesRouter } from '../coaches/coaches.js';
import { adminStatementsRouter } from '../payouts/statements.js';
import { adminFeaturesRouter } from '../features/features.js';
import { adminAccessRouter, adminRouteGuard } from './admin-access.js';
import { adminBillingRouter } from '../billing/billing.routes.js';
import { requireAuth } from '../../middleware/auth.js';
import { adminManagementRouter } from './admin-management.routes.js';
import { adminOrgsRouter } from './admin-orgs.routes.js';
import { adminPlatformRouter } from './admin-platform.routes.js';

/** /api/admin/* – chỉ quản trị viên */
export const adminRouter = Router();
adminRouter.use(requireAuth('admin'));
adminRouter.use(adminRouteGuard);
adminRouter.use(adminAccessRouter);
adminRouter.use(adminFeaturesRouter);
adminRouter.use(adminAffiliateRouter);
adminRouter.use(adminCorporateRouter);
adminRouter.use(adminCoachesRouter);
adminRouter.use(adminStatementsRouter);
adminRouter.use(adminManagementRouter);
adminRouter.use(adminPlatformRouter);
adminRouter.use(adminOrgsRouter);
adminRouter.use(adminBillingRouter);
adminRouter.use(adminAdsRouter);
