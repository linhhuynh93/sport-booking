import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import { env } from '../config/env.js';

fs.mkdirSync(path.dirname(env.dbFile), { recursive: true });

export const db = new DatabaseSync(env.dbFile);
// WAL: đọc không chặn ghi · busy_timeout: chờ tối đa 5s thay vì báo "database is locked"
// synchronous=NORMAL: an toàn với WAL, ghi nhanh hơn nhiều so với FULL
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA busy_timeout = 5000;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA temp_store = MEMORY;
`);

export type SqlParam = null | number | bigint | string;

const statements = new Map<string, StatementSync>();

function prepare(sql: string): StatementSync {
  let stmt = statements.get(sql);
  if (!stmt) {
    stmt = db.prepare(sql);
    statements.set(sql, stmt);
  }
  return stmt;
}

/** Lấy 1 dòng (T là kiểu dòng mong đợi, do người gọi khai báo) */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
export function queryOne<T>(sql: string, ...params: SqlParam[]): T | undefined {
  return prepare(sql).get(...params) as T | undefined;
}

/** Lấy nhiều dòng */
export function queryAll<T>(sql: string, ...params: SqlParam[]): T[] {
  return prepare(sql).all(...params) as T[];
}

/** INSERT / UPDATE / DELETE */
export function execute(sql: string, ...params: SqlParam[]): { changes: number; lastId: number } {
  const result = prepare(sql).run(...params);
  return { changes: Number(result.changes), lastId: Number(result.lastInsertRowid) };
}

/** Kiểm tra tồn tại */
export const exists = (sql: string, ...params: SqlParam[]): boolean => queryOne(sql, ...params) !== undefined;

/** Chạy fn trong transaction ghi (khoá DB) – lỗi thì rollback */
export function transaction<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Danh sách id → chuỗi cho mệnh đề IN (chỉ nhận số nguyên) */
export const sqlIdList = (ids: number[]): string =>
  ids.length ? ids.map((id) => Math.trunc(id)).join(',') : '0';
