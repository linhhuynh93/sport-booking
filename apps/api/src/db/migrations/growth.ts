/** Bảng cho các chức năng giai đoạn 2–3 (idempotent) – xem docs/GIAI_DOAN.md */
import { db } from '../connection.js';
import { addColumn } from './helpers.js';

export function migrateGrowth(): void {
  // bán thêm khi đặt sân
  addColumn('bookings', 'addons_total', 'INTEGER NOT NULL DEFAULT 0');
  addColumn('bookings', 'addons_summary', "TEXT NOT NULL DEFAULT ''");
  addColumn('bookings', 'addon_commission', 'INTEGER NOT NULL DEFAULT 0');
  // trả bằng tài khoản doanh nghiệp
  addColumn('bookings', 'corporate_id', 'INTEGER');
  // hội viên SanGo+
  addColumn('users', 'plus_until', 'TEXT');
  // website riêng: xác minh tên miền, giao diện
  addColumn('organizations', 'domain_token', 'TEXT');
  addColumn('organizations', 'domain_verified_at', 'TEXT');
  addColumn('organizations', 'site_theme', "TEXT NOT NULL DEFAULT 'classic'");
  // phân quyền chi tiết
  addColumn('organization_members', 'custom_role_id', 'INTEGER');
  addColumn('users', 'admin_role_id', 'INTEGER');

  db.exec(`
CREATE TABLE IF NOT EXISTS venue_addons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_venue_addons ON venue_addons(venue_id);

CREATE TABLE IF NOT EXISTS plus_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  months INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'paid',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS affiliate_products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sport TEXT,
  name TEXT NOT NULL,
  merchant TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  url TEXT NOT NULL,
  commission_rate INTEGER NOT NULL DEFAULT 5,
  clicks INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tournaments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id),
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  name TEXT NOT NULL,
  sport TEXT NOT NULL,
  date TEXT NOT NULL,
  start_hour INTEGER NOT NULL,
  end_hour INTEGER NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  entry_fee INTEGER NOT NULL DEFAULT 0,
  max_teams INTEGER NOT NULL DEFAULT 8,
  prize TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS tournament_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  team_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  members TEXT NOT NULL DEFAULT '',
  fee INTEGER NOT NULL,
  commission INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'registered',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_tournament_entries ON tournament_entries(tournament_id);

CREATE TABLE IF NOT EXISTS coaches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
  sport TEXT NOT NULL,
  district TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  price_per_hour INTEGER NOT NULL,
  experience_years INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS coach_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  coach_id INTEGER NOT NULL REFERENCES coaches(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  date TEXT NOT NULL,
  start_hour INTEGER NOT NULL,
  hours INTEGER NOT NULL,
  price INTEGER NOT NULL,
  commission INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_coach_sessions ON coach_sessions(coach_id, date);

CREATE TABLE IF NOT EXISTS corporate_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  tax_code TEXT NOT NULL DEFAULT '',
  contact_name TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  credit INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS corporate_members (
  account_id INTEGER NOT NULL REFERENCES corporate_accounts(id),
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
  PRIMARY KEY (account_id, user_id)
);
CREATE TABLE IF NOT EXISTS corporate_topups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL REFERENCES corporate_accounts(id),
  amount INTEGER NOT NULL,
  fee INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS org_custom_roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id),
  name TEXT NOT NULL,
  permissions TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admin_roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  permissions TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS member_venues (
  organization_id INTEGER NOT NULL REFERENCES organizations(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  PRIMARY KEY (organization_id, user_id, venue_id)
);

CREATE TABLE IF NOT EXISTS payout_statements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  organization_id INTEGER NOT NULL REFERENCES organizations(id),
  month TEXT NOT NULL,
  bookings INTEGER NOT NULL,
  gmv INTEGER NOT NULL,
  collected INTEGER NOT NULL,
  commission INTEGER NOT NULL,
  service_fee INTEGER NOT NULL,
  payout INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at TEXT,
  UNIQUE (organization_id, month)
);
`);
}
