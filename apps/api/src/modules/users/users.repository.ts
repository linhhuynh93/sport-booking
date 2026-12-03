import type { PublicUser, Role, UserStatus } from '@sango/shared';
import { env } from '../../config/env.js';
import { execute, queryOne } from '../../db/connection.js';

export interface UserRow extends PublicUser {
  password_hash: string;
}

export const usersRepository = {
  findById: (id: number): UserRow | undefined => queryOne<UserRow>('SELECT * FROM users WHERE id = ?', id),

  findByPhone: (phone: string): UserRow | undefined =>
    queryOne<UserRow>('SELECT * FROM users WHERE phone = ?', phone),

  findByToken: (token: string): UserRow | undefined =>
    queryOne<UserRow>(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.created_at >= datetime('now', ?)`,
      token,
      `-${env.sessionDays} days`,
    ),

  create: (data: {
    name: string;
    phone: string;
    email: string | null;
    passwordHash: string;
    role: Role;
  }): number =>
    execute(
      'INSERT INTO users(name, phone, email, password_hash, role) VALUES (?,?,?,?,?)',
      data.name,
      data.phone,
      data.email,
      data.passwordHash,
      data.role,
    ).lastId,

  updateProfile: (id: number, name: string, email: string | null): void => {
    execute('UPDATE users SET name = ?, email = ? WHERE id = ?', name, email, id);
  },

  updatePassword: (id: number, passwordHash: string): void => {
    execute('UPDATE users SET password_hash = ? WHERE id = ?', passwordHash, id);
  },

  setStatus: (id: number, status: UserStatus): void => {
    execute('UPDATE users SET status = ? WHERE id = ?', status, id);
  },

  setReputation: (id: number, reputation: number): void => {
    execute('UPDATE users SET reputation = ? WHERE id = ?', reputation, id);
  },

  /** Cộng/trừ điểm uy tín, giữ trong khoảng 0..100 */
  adjustReputation: (id: number, delta: number): void => {
    execute('UPDATE users SET reputation = MIN(100, MAX(0, reputation + ?)) WHERE id = ?', delta, id);
  },

  adminIds: (): number[] =>
    queryOne<{ ids: string | null }>(`SELECT group_concat(id) AS ids FROM users WHERE role = 'admin'`)
      ?.ids?.split(',')
      .map(Number) ?? [],

  createSession: (token: string, userId: number): void => {
    execute('INSERT INTO sessions(token, user_id) VALUES (?,?)', token, userId);
  },

  deleteSession: (token: string): void => {
    execute('DELETE FROM sessions WHERE token = ?', token);
  },

  /** Xoá phiên đăng nhập đã hết hạn (quá env.sessionDays ngày) – trả về số phiên đã xoá */
  deleteExpiredSessions: (): number =>
    execute(`DELETE FROM sessions WHERE created_at < datetime('now', ?)`, `-${String(env.sessionDays)} days`)
      .changes,

  deleteSessionsOf: (userId: number): void => {
    execute('DELETE FROM sessions WHERE user_id = ?', userId);
  },
};

export function toPublicUser(user: UserRow): PublicUser {
  const { password_hash: _hidden, ...rest } = user;
  return rest;
}
