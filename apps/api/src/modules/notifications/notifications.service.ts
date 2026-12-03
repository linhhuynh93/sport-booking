import type { Notification } from '@sango/shared';
import { execute, queryAll, queryOne } from '../../db/connection.js';

export const notificationsService = {
  /** Gửi thông báo trong app (bỏ qua nếu không có người nhận) */
  async notify(userId: number | null | undefined, title: string, body = '', link = ''): Promise<void> {
    if (userId == null) return;
    await execute(
      'INSERT INTO notifications(user_id, title, body, link) VALUES (?,?,?,?)',
      userId,
      title,
      body,
      link,
    );
  },

  list: async (userId: number): Promise<Notification[]> =>
    await queryAll<Notification>(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50',
      userId,
    ),

  unreadCount: async (userId: number): Promise<number> =>
    (
      await queryOne<{ n: number }>(
        'SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0',
        userId,
      )
    )?.n ?? 0,

  async markAllRead(userId: number): Promise<void> {
    await execute('UPDATE notifications SET read = 1 WHERE user_id = ?', userId);
  },
};
