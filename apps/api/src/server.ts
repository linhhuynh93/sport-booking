import { createApp } from './app.js';
import { env } from './config/env.js';
import { closeDb } from './db/connection.js';
import { migrate } from './db/schema.js';
import { seedGrowthIfEmpty } from './db/seed/growth.js';
import { seedIfEmpty } from './db/seed/index.js';
import { startBookingStatusJob } from './jobs/booking-status.job.js';
import { startMaintenanceJob } from './jobs/maintenance.job.js';
import { featuresRepository } from './modules/features/features.js';
import { settingsRepository } from './modules/settings/settings.repository.js';

async function main(): Promise<void> {
  await migrate();
  await settingsRepository.ensureDefaults();
  await featuresRepository.ensureDefaults();
  await seedIfEmpty();
  await seedGrowthIfEmpty();
  // cấu hình & cờ chức năng giữ trong bộ nhớ, tự làm mới định kỳ (nhiều tiến trình API vẫn đồng bộ)
  await settingsRepository.startCache();
  await featuresRepository.startCache();
  const jobs = [startBookingStatusJob(), startMaintenanceJob()];

  const server = createApp().listen(env.port, () => {
    console.info(`\nSanGo API đang chạy tại http://localhost:${String(env.port)}/api`);
  });

  const shutdown = (): void => {
    jobs.forEach(clearInterval);
    server.close(() => {
      void closeDb().finally(() => process.exit(0));
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((error: unknown) => {
  console.error('Không khởi động được API:', error);
  process.exit(1);
});
