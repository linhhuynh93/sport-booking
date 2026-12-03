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
  findById: async (id: number): Promise<Organization | undefined> =>
    await queryOne<Organization>('SELECT * FROM organizations WHERE id = ?', id),

  findPublicBySlug: async (slug: string): Promise<OrgPublic | undefined> =>
    await queryOne<OrgPublic>(
      `SELECT ${PUBLIC_COLUMNS} FROM organizations WHERE slug = ? AND status = 'active'`,
      slug,
    ),

  findPublicByDomain: async (domain: string): Promise<OrgPublic | undefined> =>
    await queryOne<OrgPublic>(
      `SELECT ${PUBLIC_COLUMNS} FROM organizations WHERE custom_domain = ? AND status = 'active'`,
      domain,
    ),

  findPublicById: async (id: number | null): Promise<OrgPublic | null> =>
    id == null
      ? null
      : ((await queryOne<OrgPublic>(`SELECT ${PUBLIC_COLUMNS} FROM organizations WHERE id = ?`, id)) ?? null),

  slugTaken: async (slug: string, exceptId = 0): Promise<boolean> =>
    !!(await queryOne('SELECT 1 FROM organizations WHERE slug = ? AND id != ?', slug, exceptId)),

  domainTaken: async (domain: string, exceptId = 0): Promise<boolean> =>
    !!(await queryOne('SELECT 1 FROM organizations WHERE custom_domain = ? AND id != ?', domain, exceptId)),

  create: async (input: OrgInput): Promise<number> =>
    (
      await execute(
        `INSERT INTO organizations(name, slug, tagline, description, logo_emoji, brand_color, phone, email, facebook,
        bank_info, custom_domain) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        ...orgValues(input),
      )
    ).lastId,

  async update(id: number, input: OrgInput): Promise<void> {
    await execute(
      `UPDATE organizations SET name=?, slug=?, tagline=?, description=?, logo_emoji=?, brand_color=?, phone=?, email=?,
        facebook=?, bank_info=?, custom_domain=? WHERE id = ?`,
      ...orgValues(input),
      id,
    );
  },

  async setSiteTheme(id: number, theme: SiteTheme): Promise<void> {
    await execute('UPDATE organizations SET site_theme = ? WHERE id = ?', theme, id);
  },

  /** Đổi tên miền → cấp mã xác minh mới, chờ xác minh lại */
  async resetDomainToken(id: number, token: string | null): Promise<void> {
    await execute(
      'UPDATE organizations SET domain_token = ?, domain_verified_at = NULL WHERE id = ?',
      token,
      id,
    );
  },

  async markDomainVerified(id: number): Promise<void> {
    await execute("UPDATE organizations SET domain_verified_at = datetime('now') WHERE id = ?", id);
  },

  async setStatus(id: number, status: OrgStatus): Promise<void> {
    await execute('UPDATE organizations SET status = ? WHERE id = ?', status, id);
  },

  listAll: async (): Promise<Organization[]> =>
    await queryAll<Organization>('SELECT * FROM organizations ORDER BY id'),

  // ----- thành viên -----
  listForUser: async (userId: number): Promise<MyOrg[]> =>
    await queryAll<MyOrg>(
      `SELECT o.id, o.name, o.slug, o.logo_emoji, o.brand_color, o.status, m.role
       FROM organization_members m JOIN organizations o ON o.id = m.organization_id
       WHERE m.user_id = ? ORDER BY m.created_at, o.id`,
      userId,
    ),

  roleOf: async (orgId: number, userId: number): Promise<OrgRole | undefined> =>
    (
      await queryOne<{ role: OrgRole }>(
        'SELECT role FROM organization_members WHERE organization_id = ? AND user_id = ?',
        orgId,
        userId,
      )
    )?.role,

  members: async (orgId: number): Promise<OrgMember[]> =>
    (
      await queryAll<Omit<OrgMember, 'venue_ids'> & { venue_list: string | null }>(
        `SELECT u.id AS user_id, u.name, u.phone, m.role, m.created_at, m.custom_role_id,
         r.name AS custom_role_name,
         (SELECT string_agg(venue_id::text, ',') FROM member_venues mv
           WHERE mv.organization_id = m.organization_id AND mv.user_id = m.user_id) AS venue_list
       FROM organization_members m JOIN users u ON u.id = m.user_id
       LEFT JOIN org_custom_roles r ON r.id = m.custom_role_id
       WHERE m.organization_id = ?
       ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, u.name`,
        orgId,
      )
    ).map(({ venue_list, ...m }) => ({
      ...m,
      venue_ids: venue_list ? venue_list.split(',').map(Number) : [],
    })),

  memberIds: async (orgId: number, roles: readonly OrgRole[]): Promise<number[]> =>
    (
      await queryAll<{ user_id: number }>(
        `SELECT user_id FROM organization_members WHERE organization_id = ? AND role IN (${roles.map(() => '?').join(',')})`,
        orgId,
        ...roles,
      )
    ).map((r) => r.user_id),

  countRole: async (orgId: number, role: OrgRole): Promise<number> =>
    (
      await queryOne<{ n: number }>(
        'SELECT COUNT(*) AS n FROM organization_members WHERE organization_id = ? AND role = ?',
        orgId,
        role,
      )
    )?.n ?? 0,

  async addMember(orgId: number, userId: number, role: OrgRole): Promise<void> {
    await execute(
      'INSERT INTO organization_members(organization_id, user_id, role) VALUES (?,?,?)',
      orgId,
      userId,
      role,
    );
  },

  async setRole(orgId: number, userId: number, role: OrgRole): Promise<void> {
    await execute(
      'UPDATE organization_members SET role = ? WHERE organization_id = ? AND user_id = ?',
      role,
      orgId,
      userId,
    );
  },

  async removeMember(orgId: number, userId: number): Promise<void> {
    await execute(
      'DELETE FROM organization_members WHERE organization_id = ? AND user_id = ?',
      orgId,
      userId,
    );
    await execute('DELETE FROM member_venues WHERE organization_id = ? AND user_id = ?', orgId, userId);
  },

  counts: async (orgId: number): Promise<{ venue_count: number; member_count: number }> =>
    (await queryOne<{ venue_count: number; member_count: number }>(
      `SELECT (SELECT COUNT(*) FROM venues WHERE organization_id = ?) AS venue_count,
              (SELECT COUNT(*) FROM organization_members WHERE organization_id = ?) AS member_count`,
      orgId,
      orgId,
    )) ?? { venue_count: 0, member_count: 0 },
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
