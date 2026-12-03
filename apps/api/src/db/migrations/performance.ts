import { db } from '../connection.js';

/** Index cho các truy vấn chạy thường xuyên (chuông thông báo, trang cụm sân, tác vụ nền, đăng nhập) */
export function migratePerformance(): void {
  db.exec(`
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_reviews_venue ON reviews(venue_id, hidden);
CREATE INDEX IF NOT EXISTS idx_bookings_status_date ON bookings(status, date);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_created ON sessions(created_at);
`);
  // cập nhật thống kê cho bộ lập kế hoạch truy vấn (nhanh, chỉ phân tích bảng cần thiết)
  db.exec('PRAGMA optimize;');
}
