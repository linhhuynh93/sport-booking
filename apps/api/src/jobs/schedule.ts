import type { PoolClient } from 'pg';
import { pool } from '../db/connection.js';

/**
 * Chạy job ngay rồi lặp lại mỗi intervalMs. Không chạy chồng nếu lần trước chưa xong; lỗi chỉ ghi log.
 * Khi có nhiều tiến trình API, khoá pg_try_advisory_lock đảm bảo chỉ 1 tiến trình chạy job tại một thời điểm.
 */
export function scheduleJob(name: string, job: () => Promise<void>, intervalMs: number): NodeJS.Timeout {
  const lockKey = `job:${name}`;
  let running = false;
  const tick = async (): Promise<void> => {
    if (running) return;
    running = true;
    let client: PoolClient | undefined;
    try {
      client = await pool.connect();
      const { rows } = await client.query<{ ok: boolean }>(
        'SELECT pg_try_advisory_lock(hashtext($1)) AS ok',
        [lockKey],
      );
      if (!rows[0]?.ok) return;
      try {
        await job();
      } finally {
        await client.query('SELECT pg_advisory_unlock(hashtext($1))', [lockKey]);
      }
    } catch (error) {
      console.error(`[job:${name}]`, error);
    } finally {
      client?.release();
      running = false;
    }
  };
  void tick();
  return setInterval(() => void tick(), intervalMs);
}
