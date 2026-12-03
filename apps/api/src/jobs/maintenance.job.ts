import { exec } from '../db/connection.js';
import { usersRepository } from '../modules/users/users.repository.js';
import { scheduleJob } from './schedule.js';

/** Dọn dẹp định kỳ: xoá phiên đăng nhập hết hạn, cập nhật thống kê truy vấn PostgreSQL */
export async function runMaintenance(): Promise<void> {
  const removed = await usersRepository.deleteExpiredSessions();
  if (removed > 0) console.info(`[maintenance] Đã xoá ${String(removed)} phiên đăng nhập hết hạn`);
  await exec('ANALYZE');
}

export function startMaintenanceJob(intervalMs = 60 * 60_000): NodeJS.Timeout {
  return scheduleJob('maintenance', runMaintenance, intervalMs);
}
