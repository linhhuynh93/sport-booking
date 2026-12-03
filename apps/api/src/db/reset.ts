/**
 * Xoá toàn bộ dữ liệu (DROP SCHEMA public) – lần khởi động API sau tự tạo lại bảng và dữ liệu mẫu.
 *   npm run db:reset            (dùng DATABASE_URL, mặc định CSDL dev localhost:5432)
 */
import { closeDb, exec } from './connection.js';
import { env } from '../config/env.js';

async function main(): Promise<void> {
  if (env.isProduction && process.env.CONFIRM_RESET !== 'yes') {
    throw new Error('Đang ở production – đặt CONFIRM_RESET=yes nếu thật sự muốn xoá toàn bộ dữ liệu');
  }
  await exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  console.info('Đã xoá dữ liệu. Khởi động lại API để tạo dữ liệu mẫu.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => void closeDb());
