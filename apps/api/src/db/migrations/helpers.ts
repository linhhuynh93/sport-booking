import { db, queryAll } from '../connection.js';

export function hasColumn(table: string, column: string): boolean {
  return queryAll<{ name: string }>(`PRAGMA table_info(${table})`).some((c) => c.name === column);
}

/** Thêm cột nếu chưa có (idempotent) */
export function addColumn(table: string, column: string, definition: string): void {
  if (!hasColumn(table, column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}
