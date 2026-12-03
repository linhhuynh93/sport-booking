import path from 'node:path';

const API_ROOT = path.resolve(__dirname, '..', '..');

const isProd = process.env.NODE_ENV === 'production';

/** Cấu hình đọc từ biến môi trường, có giá trị mặc định cho môi trường dev */
export const env = {
  port: Number(process.env.PORT ?? 4000),
  isProduction: isProd,
  dbFile: process.env.DB_FILE ?? path.join(API_ROOT, 'data', 'sango.db'),
  sessionDays: 30,
  /** Tên miền gốc: website riêng của tổ chức chạy ở <slug>.<rootDomain> (dev: thanhcong.localhost) */
  rootDomain: (process.env.ROOT_DOMAIN ?? 'localhost').toLowerCase(),
  /** Địa chỉ 3 site (chạy tách biệt) – dùng cho liên kết giữa các site */
  siteUrls: {
    player: process.env.PLAYER_URL ?? (isProd ? 'http://localhost:3000' : 'http://localhost:5173'),
    owner: process.env.OWNER_URL ?? (isProd ? 'http://localhost:3001' : 'http://localhost:5174'),
    admin: process.env.ADMIN_URL ?? (isProd ? 'http://localhost:3002' : 'http://localhost:5175'),
  },
} as const;
