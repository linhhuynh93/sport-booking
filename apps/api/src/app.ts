import express, { type Express } from 'express';
import { attachUser } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { adsRouter } from './modules/ads/ads.routes.js';
import { affiliateRouter } from './modules/affiliate/affiliate.js';
import { coachesRouter } from './modules/coaches/coaches.js';
import { membershipRouter } from './modules/membership/membership.js';
import { tournamentsRouter } from './modules/tournaments/tournaments.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { bookingsRouter } from './modules/bookings/bookings.routes.js';
import { metaRouter } from './modules/catalog/meta.routes.js';
import { favoritesRouter } from './modules/favorites/favorites.routes.js';
import { matchesRouter } from './modules/matches/matches.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { organizationsRouter } from './modules/organizations/organizations.routes.js';
import { ownerRouter } from './modules/owner/owner.routes.js';
import { reviewsRouter } from './modules/reviews/reviews.routes.js';
import { venuesRouter } from './modules/venues/venues.routes.js';

function createApiRouter(): express.Router {
  const api = express.Router();
  api.use(express.json({ limit: '1mb' }));
  api.use(attachUser);

  api.use(metaRouter);
  api.use(authRouter);
  api.use('/notifications', notificationsRouter);
  api.use('/venues', venuesRouter);
  api.use('/orgs', organizationsRouter);
  api.use(bookingsRouter);
  api.use('/reviews', reviewsRouter);
  api.use('/favorites', favoritesRouter);
  api.use(matchesRouter);
  api.use('/ads', adsRouter);
  api.use('/affiliate', affiliateRouter);
  api.use('/plus', membershipRouter);
  api.use(tournamentsRouter);
  api.use(coachesRouter);
  api.use('/owner', ownerRouter);
  api.use('/admin', adminRouter);

  api.use(notFoundHandler);
  api.use(errorHandler);
  return api;
}

export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  // site chạy sau proxy (máy chủ site / Docker network) → lấy IP thật từ X-Forwarded-For
  app.set('trust proxy', ['loopback', 'uniquelocal']);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });
  app.use('/api', createApiRouter());
  // API chạy riêng: 3 site (người chơi, chủ sân, admin) là các máy chủ độc lập, chuyển tiếp /api về đây
  app.use((_req, res) => {
    res.status(404).json({ error: 'SanGo API – chỉ phục vụ đường dẫn /api/*' });
  });
  return app;
}
