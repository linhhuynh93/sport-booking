/**
 * Job định kỳ cập nhật trạng thái đơn:
 *  - Đơn đã xác nhận mà qua giờ kết thúc → hoàn thành
 *  - Đơn chờ xác nhận mà tới giờ chơi → tự huỷ
 */
import { execute, queryAll } from '../db/connection.js';
import { nowVN } from '../lib/time.js';
import { scheduleJob } from './schedule.js';
import { runAutoPayouts } from '../modules/payouts/statements.js';
import { matchesRepository } from '../modules/matches/matches.repository.js';
import { notificationsService } from '../modules/notifications/notifications.service.js';

export async function updateBookingStatuses(): Promise<void> {
  const now = nowVN();

  await execute(
    `UPDATE bookings SET status = 'completed',
       payment_status = CASE WHEN payment_status = 'unpaid' THEN 'paid' ELSE payment_status END,
       updated_at = datetime('now')
     WHERE status = 'confirmed' AND (date < ? OR (date = ? AND end_hour <= ?))`,
    now.date,
    now.date,
    now.hour,
  );

  const expired = await queryAll<{ id: number; user_id: number | null; code: string }>(
    `SELECT id, user_id, code FROM bookings WHERE status = 'pending' AND (date < ? OR (date = ? AND start_hour <= ?))`,
    now.date,
    now.date,
    now.hour,
  );
  for (const booking of expired) {
    await execute(
      `UPDATE bookings SET status = 'cancelled', commission = 0,
         note = note || ' [Tự huỷ: chủ sân không xác nhận kịp]', updated_at = datetime('now') WHERE id = ?`,
      booking.id,
    );
    await notificationsService.notify(
      booking.user_id,
      'Đơn đã bị huỷ tự động',
      `Đơn ${booking.code} không được chủ sân xác nhận trước giờ chơi.`,
      '/bookings',
    );
  }

  await matchesRepository.closeFinished();
  await runAutoPayouts();
}

export function startBookingStatusJob(intervalMs = 60_000): NodeJS.Timeout {
  return scheduleJob('booking-status', updateBookingStatuses, intervalMs);
}
