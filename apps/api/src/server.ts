process.removeAllListeners('warning'); // ẩn cảnh báo "SQLite is experimental" của Node 22

import { createApp } from './app.js';
import { env } from './config/env.js';
import { migrate } from './db/schema.js';
import { seedGrowthIfEmpty } from './db/seed/growth.js';
import { seedIfEmpty } from './db/seed/index.js';
import { startBookingStatusJob } from './jobs/booking-status.job.js';
import { startMaintenanceJob } from './jobs/maintenance.job.js';
import { featuresRepository } from './modules/features/features.js';
import { settingsRepository } from './modules/settings/settings.repository.js';

migrate();
settingsRepository.ensureDefaults();
featuresRepository.ensureDefaults();
seedIfEmpty();
seedGrowthIfEmpty();
startBookingStatusJob();
startMaintenanceJob();

createApp().listen(env.port, () => {
  console.info(`\nSanGo API đang chạy tại http://localhost:${env.port}/api`);
});
