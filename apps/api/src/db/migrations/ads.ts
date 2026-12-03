/** Banner nhãn hàng (idempotent) */
import { db } from '../connection.js';

export function migrateAds(): void {
  db.exec(`
CREATE TABLE IF NOT EXISTS ads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  advertiser TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  cta TEXT NOT NULL DEFAULT 'Xem ngay',
  url TEXT NOT NULL,
  placement TEXT NOT NULL,
  sport TEXT,
  starts_on TEXT NOT NULL,
  ends_on TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ads_run ON ads(placement, starts_on, ends_on);
`);
}
