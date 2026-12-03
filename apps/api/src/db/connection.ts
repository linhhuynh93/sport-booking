import { AsyncLocalStorage } from 'node:async_hooks';
import pg from 'pg';
import { env } from '../config/env.js';

/**
 * Kết nối PostgreSQL (pool). Giữ API quen thuộc: queryOne / queryAll / execute / transaction,
 * viết SQL với dấu ? – tự đổi sang $1, $2… trước khi gửi.
 */

// COUNT/SUM trả về int8/numeric dạng chuỗi → đổi sang number (tiền VND nằm trong giới hạn an toàn)
pg.types.setTypeParser(pg.types.builtins.INT8, (v) => Number(v));
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (v) => Number(v));

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  max: env.dbPoolSize,
  idleTimeoutMillis: 30_000,
  // không đợi mãi khi CSDL quá tải
  connectionTimeoutMillis: 10_000,
  statement_timeout: 15_000,
});

pool.on('error', (error) => {
  console.error('[db] Lỗi kết nối PostgreSQL:', error.message);
});

export type SqlParam = null | number | bigint | string | boolean;

/** Transaction đang chạy (theo luồng async) – mọi truy vấn bên trong tự dùng chung 1 kết nối */
const txStorage = new AsyncLocalStorage<pg.PoolClient>();
const runner = (): pg.Pool | pg.PoolClient => txStorage.getStore() ?? pool;

/** Đổi ? → $n (bỏ qua ? nằm trong chuỗi '...'), có bộ nhớ đệm */
const converted = new Map<string, string>();
function toPg(sql: string): string {
  let out = converted.get(sql);
  if (out !== undefined) return out;
  let n = 0;
  let inString = false;
  out = '';
  for (const ch of sql) {
    if (ch === "'") inString = !inString;
    out += ch === '?' && !inString ? `$${String(++n)}` : ch;
  }
  // INSERT không có RETURNING → trả về dòng vừa thêm để lấy id
  if (/^\s*INSERT\b/i.test(out) && !/\bRETURNING\b/i.test(out)) out += ' RETURNING *';
  converted.set(sql, out);
  return out;
}

async function run<T extends pg.QueryResultRow>(sql: string, params: SqlParam[]): Promise<pg.QueryResult<T>> {
  return await runner().query<T>(toPg(sql), params);
}

/** Lấy 1 dòng (T là kiểu dòng mong đợi, do người gọi khai báo) */

export async function queryOne<T>(sql: string, ...params: SqlParam[]): Promise<T | undefined> {
  const result = await run(sql, params);
  return result.rows[0] as T | undefined;
}

/** Lấy nhiều dòng */

export async function queryAll<T>(sql: string, ...params: SqlParam[]): Promise<T[]> {
  const result = await run(sql, params);
  return result.rows as T[];
}

/** INSERT / UPDATE / DELETE – lastId là id của dòng vừa thêm (0 nếu không có) */
export async function execute(
  sql: string,
  ...params: SqlParam[]
): Promise<{ changes: number; lastId: number }> {
  const result = await run<{ id?: unknown }>(sql, params);
  const id = result.rows[0]?.id;
  return { changes: result.rowCount ?? 0, lastId: typeof id === 'number' ? id : 0 };
}

/** Chạy nhiều câu lệnh SQL (không tham số) – dùng cho schema/bảo trì */
export async function exec(sql: string): Promise<void> {
  await runner().query(sql);
}

/** Kiểm tra tồn tại */
export const exists = async (sql: string, ...params: SqlParam[]): Promise<boolean> =>
  (await queryOne(sql, ...params)) !== undefined;

/**
 * Chạy fn trong transaction – lỗi thì rollback. Gọi lồng nhau dùng lại transaction ngoài.
 * Mặc định giữ khoá ghi chung (pg_advisory_xact_lock) trong suốt transaction – giống BEGIN IMMEDIATE
 * của SQLite trước đây: kiểm tra trùng giờ rồi mới ghi đơn, trừ quỹ… không bị 2 yêu cầu chen nhau.
 * Truyền lockKey riêng (VD `court:12`) để các transaction không liên quan chạy song song.
 */
export async function transaction<T>(fn: () => Promise<T>, lockKey = 'sango:write'): Promise<T> {
  if (txStorage.getStore()) return await fn();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [lockKey]);
    const result = await txStorage.run(client, fn);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/** Danh sách id → chuỗi cho mệnh đề IN (chỉ nhận số nguyên) */
export const sqlIdList = (ids: number[]): string =>
  ids.length ? ids.map((id) => Math.trunc(id)).join(',') : '0';

export async function closeDb(): Promise<void> {
  await pool.end();
}
