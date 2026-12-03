/**
 * Chuyển DB cũ (cụm sân gắn trực tiếp chủ sân) sang mô hình tổ chức.
 * Idempotent: chạy mỗi lần khởi động, chỉ xử lý phần chưa chuyển.
 */
import { db, execute, queryAll } from '../connection.js';
import { slugify } from '../../lib/slug.js';
import { hasColumn } from './helpers.js';

function uniqueSlug(base: string): string {
  const root = slugify(base) || 'to-chuc';
  let slug = root;
  for (let i = 2; queryAll('SELECT 1 FROM organizations WHERE slug = ?', slug).length; i++)
    slug = `${root}-${String(i)}`;
  return slug;
}

export function migrateToOrganizations(): void {
  if (!hasColumn('venues', 'organization_id')) {
    db.exec('ALTER TABLE venues ADD COLUMN organization_id INTEGER REFERENCES organizations(id)');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_venues_org ON venues(organization_id)');

  const owners = queryAll<{ owner_id: number; name: string; phone: string; bank_info: string }>(
    `SELECT v.owner_id, u.name, u.phone, MIN(v.bank_info) AS bank_info
     FROM venues v JOIN users u ON u.id = v.owner_id
     WHERE v.organization_id IS NULL GROUP BY v.owner_id`,
  );
  for (const owner of owners) {
    // dùng lại tổ chức chủ sân đang sở hữu nếu có, không thì tạo mới
    const existing = queryAll<{ organization_id: number }>(
      `SELECT organization_id FROM organization_members WHERE user_id = ? AND role = 'owner' LIMIT 1`,
      owner.owner_id,
    )[0];
    const orgId =
      existing?.organization_id ??
      execute(
        'INSERT INTO organizations(name, slug, phone, bank_info) VALUES (?,?,?,?)',
        owner.name,
        uniqueSlug(owner.name),
        owner.phone,
        owner.bank_info,
      ).lastId;
    execute(
      `INSERT OR IGNORE INTO organization_members(organization_id, user_id, role) VALUES (?,?,'owner')`,
      orgId,
      owner.owner_id,
    );
    execute(
      'UPDATE venues SET organization_id = ? WHERE owner_id = ? AND organization_id IS NULL',
      orgId,
      owner.owner_id,
    );
  }
}
