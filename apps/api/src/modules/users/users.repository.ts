import type { PublicUser, Role, UserStatus } from '@sango/shared';
import { env } from '../../config/env.js';
import { execute, queryOne } from '../../db/connection.js';

export interface UserRow extends PublicUser {
  password_hash: string;
}

export const usersRepository = {
  findById: async (id: number): Promise<UserRow | undefined> =>
    await queryOne<UserRow>('SELECT * FROM users WHERE id = ?', id),

  findByPhone: async (phone: string): Promise<UserRow | undefined> =>
    await queryOne<UserRow>('SELECT * FROM users WHERE phone = ?', phone),

  findByToken: async (token: string): Promise<UserRow | undefined> =>
    await queryOne<UserRow>(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.created_at >= datetime('now', ?)`,
      token,
      `-${env.sessionDays} days`,
    ),

  create: async (data: {
    name: string;
    phone: string;
    email: string | null;
    passwordHash: string;
    role: Role;
  }): Promise<number> =>
    (
      await execute(
        'INSERT INTO users(name, phone, email, password_hash, role) VALUES (?,?,?,?,?)',
        data.name,
        data.phone,
        data.email,
        data.passwordHash,
        data.role,
      )
    ).lastId,

  updateProfile: async (id: number, name: string, email: string | null): Promise<void> => {
    await execute('UPDATE users SET name = ?, email = ? WHERE id = ?', name, email, id);
  },

  updatePassword: async (id: number, passwordHash: string): Promise<void> => {
    await execute('UPDATE users SET password_hash = ? WHERE id = ?', passwordHash, id);
  },

  setStatus: async (id: number, status: UserStatus): Promise<void> => {
    await execute('UPDATE users SET status = ? WHERE id = ?', status, id);
  },

  setReputation: async (id: number, reputation: number): Promise<void> => {
    await execute('UPDATE users SET reputation = ? WHERE id = ?', reputation, id);
  },

  /** Cộng/trừ điểm uy tín, giữ trong khoảng 0..100 */
  adjustReputation: async (id: number, delta: number): Promise<void> => {
    await execute(
      'UPDATE users SET reputation = LEAST(100, GREATEST(0, reputation + ?)) WHERE id = ?',
      delta,
      id,
    );
  },

  adminIds: async (): Promise<number[]> =>
    (
      await queryOne<{ ids: string | null }>(
        `SELECT string_agg(id::text, ',') AS ids FROM users WHERE role = 'admin'`,
      )
    )?.ids
      ?.split(',')
      .map(Number) ?? [],

  createSession: async (token: string, userId: number): Promise<void> => {
    await execute('INSERT INTO sessions(token, user_id) VALUES (?,?)', token, userId);
  },

  deleteSession: async (token: string): Promise<void> => {
    await execute('DELETE FROM sessions WHERE token = ?', token);
  },

  /** Xoá phiên đăng nhập đã hết hạn (quá env.sessionDays ngày) – trả về số phiên đã xoá */
  deleteExpiredSessions: async (): Promise<number> =>
    (
      await execute(
        `DELETE FROM sessions WHERE created_at < datetime('now', ?)`,
        `-${String(env.sessionDays)} days`,
      )
    ).changes,

  deleteSessionsOf: async (userId: number): Promise<void> => {
    await execute('DELETE FROM sessions WHERE user_id = ?', userId);
  },
};

export function toPublicUser(user: UserRow): PublicUser {
  const { password_hash: _hidden, ...rest } = user;
  return rest;
}
