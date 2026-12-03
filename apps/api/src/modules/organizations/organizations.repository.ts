import type {
  MyOrg,
  OrgInput,
  OrgMember,
  OrgPublic,
  OrgRole,
  OrgStatus,
  Organization,
  SiteTheme,
} from '@sango/shared';
import { execute, queryAll, queryOne } from '../../db/connection.js';

const PUBLIC_COLUMNS =
  'id, name, slug, tagline, description, logo_emoji, brand_color, phone, email, facebook, site_theme';

export const organizationsRepository = {
  findById: (id: number): Organization | undefined =>
    queryOne<Organization>('SELECT * FROM organizations WHERE id = ?', id),

  findPublicBySlug: (slug: string): OrgPublic | undefined =>
    queryOne<OrgPublic>(
      `SELECT ${PUBLIC_COLUMNS} FROM organizations WHERE slug = ? AND status = 'active'`,
      slug,
    ),

  findPublicByDomain: (domain: string): OrgPublic | undefined =>
    queryOne<OrgPublic>(
      `SELECT ${PUBLIC_COLUMNS} FROM organizations WHERE custom_domain = ? AND status = 'active'`,
      domain,
    ),

  findPublicById: (id: number | null): OrgPublic | null =>
    id == null
      ? null
      : (queryOne<OrgPublic>(`SELECT ${PUBLIC_COLUMNS} FROM organizations WHERE id = ?`, id) ?? null),

  slugTaken: (slug: string, exceptId = 0): boolean =>
    !!queryOne('SELECT 1 FROM organizations WHERE slug = ? AND id != ?', slug, exceptId),

  domainTaken: (domain: string, exceptId = 0): boolean =>
    !!queryOne('SELECT 1 FROM organizations WHERE custom_domain = ? AND id != ?', domain, exceptId),

  create: (input: OrgInput): number =>
    execute(
      `INSERT INTO organizations(name, slug, tagline, description, logo_emoji, brand_color, phone, email, facebook,
        bank_info, custom_domain) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      ...orgValues(input),
    ).lastId,

  update(id: number, input: OrgInput): void {
    execute(
      `UPDATE organizations SET name=?, slug=?, tagline=?, description=?, logo_emoji=?, brand_color=?, phone=?, email=?,
        facebook=?, bank_info=?, custom_domain=? WHERE id = ?`,
      ...orgValues(input),
      id,
    );
  },

  setSiteTheme(id: number, theme: SiteTheme): void {
    execute('UPDATE organizations SET site_theme = ? WHERE id = ?', theme, id);
  },

  /** Đổi tên miền → cấp mã xác minh mới, chờ xác minh lại */
  resetDomainToken(id: number, token: string | null): void {
    execute('UPDATE organizations SET domain_token = ?, domain_verified_at = NULL WHERE id = ?', token, id);
  },

  markDomainVerified(id: number): void {
    execute("UPDATE organizations SET domain_verified_at = datetime('now') WHERE id = ?", id);
  },

  setStatus(id: number, status: OrgStatus): void {
    execute('UPDATE organizations SET status = ? WHERE id = ?', status, id);
  },

  listAll: (): Organization[] => queryAll<Organization>('SELECT * FROM organizations ORDER BY id'),

  // ----- thành viên -----
  listForUser: (userId: number): MyOrg[] =>
    queryAll<MyOrg>(
      `SELECT o.id, o.name, o.slug, o.logo_emoji, o.brand_color, o.status, m.role
       FROM organization_members m JOIN organizations o ON o.id = m.organization_id
       WHERE m.user_id = ? ORDER BY m.created_at, o.id`,
      userId,
    ),

  roleOf: (orgId: number, userId: number): OrgRole | undefined =>
    queryOne<{ role: OrgRole }>(
      'SELECT role FROM organization_members WHERE organization_id = ? AND user_id = ?',
      orgId,
      userId,
    )?.role,

  members: (orgId: number): OrgMember[] =>
    queryAll<Omit<OrgMember, 'venue_ids'> & { venue_list: string | null }>(
      `SELECT u.id AS user_id, u.name, u.phone, m.role, m.created_at, m.custom_role_id,
         r.name AS custom_role_name,
         (SELECT GROUP_CONCAT(venue_id) FROM member_venues mv
           WHERE mv.organization_id = m.organization_id AND mv.user_id = m.user_id) AS venue_list
       FROM organization_members m JOIN users u ON u.id = m.user_id
       LEFT JOIN org_custom_roles r ON r.id = m.custom_role_id
       WHERE m.organization_id = ?
       ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, u.name`,
      orgId,
    ).map(({ venue_list, ...m }) => ({
      ...m,
      venue_ids: venue_list ? venue_list.split(',').map(Number) : [],
    })),

  memberIds: (orgId: number, roles: readonly OrgRole[]): number[] =>
    queryAll<{ user_id: number }>(
      `SELECT user_id FROM organization_members WHERE organization_id = ? AND role IN (${roles.map(() => '?').join(',')})`,
      orgId,
      ...roles,
    ).map((r) => r.user_id),

  countRole: (orgId: number, role: OrgRole): number =>
    queryOne<{ n: number }>(
      'SELECT COUNT(*) AS n FROM organization_members WHERE organization_id = ? AND role = ?',
      orgId,
      role,
    )?.n ?? 0,

  addMember(orgId: number, userId: number, role: OrgRole): void {
    execute(
      'INSERT INTO organization_members(organization_id, user_id, role) VALUES (?,?,?)',
      orgId,
      userId,
      role,
    );
  },

  setRole(orgId: number, userId: number, role: OrgRole): void {
    execute(
      'UPDATE organization_members SET role = ? WHERE organization_id = ? AND user_id = ?',
      role,
      orgId,
      userId,
    );
  },

  removeMember(orgId: number, userId: number): void {
    execute('DELETE FROM organization_members WHERE organization_id = ? AND user_id = ?', orgId, userId);
    execute('DELETE FROM member_venues WHERE organization_id = ? AND user_id = ?', orgId, userId);
  },

  counts: (orgId: number): { venue_count: number; member_count: number } =>
    queryOne<{ venue_count: number; member_count: number }>(
      `SELECT (SELECT COUNT(*) FROM venues WHERE organization_id = ?) AS venue_count,
              (SELECT COUNT(*) FROM organization_members WHERE organization_id = ?) AS member_count`,
      orgId,
      orgId,
    ) ?? { venue_count: 0, member_count: 0 },
};

function orgValues(o: OrgInput): (string | null)[] {
  return [
    o.name,
    o.slug,
    o.tagline,
    o.description,
    o.logo_emoji,
    o.brand_color,
    o.phone,
    o.email,
    o.facebook,
    o.bank_info,
    o.custom_domain || null,
  ];
}
