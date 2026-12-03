import { db } from '../db/connection.js';
import { usersRepository } from '../modules/users/users.repository.js';

/** Dọn dẹp định kỳ: xoá phiên đăng nhập hết hạn, cập nhật thống kê truy vấn SQLite */
export function runMaintenance(): void {
  const removed = usersRepository.deleteExpiredSessions();
  if (removed > 0) console.info(`[maintenance] Đã xoá ${String(removed)} phiên đăng nhập hết hạn`);
  db.exec('PRAGMA optimize;');
}

export function startMaintenanceJob(intervalMs = 60 * 60_000): NodeJS.Timeout {
  runMaintenance();
  return setInterval(runMaintenance, intervalMs);
}
