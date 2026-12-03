/** Gói dịch vụ, đẩy top, phí tiện ích, hoá đơn dịch vụ (idempotent) */
import { db } from '../connection.js';
import { addColumn } from './helpers.js';

export function migrateBilling(): void {
  addColumn('organizations', 'plan', "TEXT NOT NULL DEFAULT 'free'");
  addColumn('organizations', 'plan_expires_at', 'TEXT');
  addColumn('venues', 'featured_until', 'TEXT');
  addColumn('bookings', 'service_fee', 'INTEGER NOT NULL DEFAULT 0');
  db.exec(`
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  organization_id INTEGER NOT NULL REFERENCES organizations(id),
  kind TEXT NOT NULL,
  item TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  venue_id INTEGER REFERENCES venues(id),
  days INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_invoices_org ON invoices(organization_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
`);
}
