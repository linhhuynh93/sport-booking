import type { Meta } from '@sango/shared';
import { Router } from 'express';
import { nowVN, todayVN } from '../../lib/time.js';
import { env } from '../../config/env.js';
import { featuresRepository } from '../features/features.js';
import { resolveSite } from '../organizations/site.js';
import { settingsRepository } from '../settings/settings.repository.js';
import { AMENITIES, BOOKING_STATUS, DISTRICTS, SPORTS } from './catalog.js';

export const metaRouter = Router();

/** Danh mục & cấu hình client cần khi khởi động */
metaRouter.get('/meta', async (req, res) => {
  const meta: Meta = {
    sports: SPORTS,
    districts: DISTRICTS,
    amenities: AMENITIES,
    statuses: BOOKING_STATUS,
    today: todayVN(),
    now: nowVN(),
    settings: settingsRepository.get(),
    site: await resolveSite(req),
    root_domain: env.rootDomain,
    features: featuresRepository.flags(),
    site_urls: env.siteUrls,
  };
  res.json(meta);
});
