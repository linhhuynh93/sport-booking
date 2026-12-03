import type { Notification } from '@sango/shared';
import { execute, queryAll, queryOne } from '../../db/connection.js';

export const notificationsService = {
  /** Gửi thông báo trong app (bỏ qua nếu không có người nhận) */
  notify(userId: number | null | undefined, title: string, body = '', link = ''): void {
    if (userId == null) return;
    execute(
      'INSERT INTO notifications(user_id, title, body, link) VALUES (?,?,?,?)',
      userId,
      title,
      body,
      link,
    );
  },

  list: (userId: number): Notification[] =>
    queryAll<Notification>('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50', userId),

  unreadCount: (userId: number): number =>
    queryOne<{ n: number }>('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0', userId)
      ?.n ?? 0,

  markAllRead(userId: number): void {
    execute('UPDATE notifications SET read = 1 WHERE user_id = ?', userId);
  },
};
