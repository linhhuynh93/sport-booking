/** Phân quyền chi tiết trong tổ chức chủ sân: vai trò có sẵn + vai trò tuỳ chỉnh + giới hạn cụm sân */
import type { OrgCustomRole, OrgPermission, OrgRole, PermissionDef } from '@sango/shared';
import { execute, queryAll, queryOne, transaction } from '../../db/connection.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { z } from '../../lib/validation.js';

export const ORG_PERMISSIONS: PermissionDef<OrgPermission>[] = [
  { key: 'schedule', group: 'Vận hành', label: 'Xem lịch sân', description: 'Lưới lịch sân theo ngày' },
  { key: 'bookings.view', group: 'Vận hành', label: 'Xem đơn đặt', description: 'Danh sách & chi tiết đơn' },
  {
    key: 'bookings.manage',
    group: 'Vận hành',
    label: 'Xử lý đơn',
    description: 'Xác nhận, huỷ, hoàn thành, đánh dấu không đến',
  },
  {
    key: 'bookings.walkin',
    group: 'Vận hành',
    label: 'Nhập khách vãng lai',
    description: 'Thêm khách tại quầy, khoá lịch',
  },
  { key: 'bookings.payment', group: 'Vận hành', label: 'Thu tiền', description: 'Ghi nhận đã thu tiền đơn' },
  { key: 'customers', group: 'Vận hành', label: 'Khách hàng', description: 'Danh sách khách & lịch sử' },
  { key: 'stats', group: 'Kinh doanh', label: 'Xem doanh thu', description: 'Trang tổng quan, thống kê' },
  {
    key: 'venues.manage',
    group: 'Kinh doanh',
    label: 'Quản lý cụm sân & giá',
    description: 'Thêm/sửa cụm sân, sân con, bảng giá',
  },
  {
    key: 'addons',
    group: 'Kinh doanh',
    label: 'Dịch vụ bán thêm',
    description: 'Thuê vợt, nước, trọng tài…',
  },
  { key: 'vouchers', group: 'Kinh doanh', label: 'Mã giảm giá', description: 'Tạo, bật/tắt voucher' },
  { key: 'reviews', group: 'Kinh doanh', label: 'Đánh giá', description: 'Xem & trả lời đánh giá' },
  { key: 'tournaments', group: 'Kinh doanh', label: 'Giải đấu', description: 'Tạo giải, xem đội đăng ký' },
  { key: 'payouts', group: 'Quản trị', label: 'Đối soát', description: 'Xem số tiền sàn chuyển hằng tháng' },
  {
    key: 'org.settings',
    group: 'Quản trị',
    label: 'Cài đặt tổ chức & website',
    description: 'Thông tin, tên miền, giao diện',
  },
  {
    key: 'members',
    group: 'Quản trị',
    label: 'Thành viên & phân quyền',
    description: 'Thêm người, giao quyền',
  },
  { key: 'billing', group: 'Quản trị', label: 'Gói dịch vụ', description: 'Mua gói, đẩy top, hoá đơn' },
];

const ALL = ORG_PERMISSIONS.map((p) => p.key);
const STAFF: OrgPermission[] = [
  'schedule',
  'bookings.view',
  'bookings.manage',
  'bookings.walkin',
  'bookings.payment',
  'customers',
];
const MANAGER: OrgPermission[] = [
  ...STAFF,
  'stats',
  'venues.manage',
  'addons',
  'vouchers',
  'reviews',
  'tournaments',
];

export const ROLE_PRESETS: Record<OrgRole, OrgPermission[]> = { owner: ALL, manager: MANAGER, staff: STAFF };

export const orgRoleSchema = z.object({
  name: z.string().trim().min(2, 'Tên vai trò quá ngắn').max(40),
  permissions: z
    .array(z.enum(ALL as [OrgPermission, ...OrgPermission[]]))
    .min(1, 'Chọn ít nhất 1 quyền')
    .transform((list) => [...new Set(list)]),
});
export const memberAccessSchema = z.object({
  custom_role_id: z.coerce.number().int().positive().nullable().default(null),
  venue_ids: z.array(z.coerce.number().int().positive()).max(200).default([]),
});

interface RoleRow {
  id: number;
  organization_id: number;
  name: string;
  permissions: string;
}
const parsePerms = (json: string): OrgPermission[] => {
  const list = JSON.parse(json) as unknown;
  return Array.isArray(list) ? (list.filter((p) => ALL.includes(p as OrgPermission)) as OrgPermission[]) : [];
};

export const orgAccessRepository = {
  roles: async (orgId: number): Promise<OrgCustomRole[]> =>
    (
      await queryAll<RoleRow & { member_count: number }>(
        `SELECT r.*, (SELECT COUNT(*) FROM organization_members m WHERE m.custom_role_id = r.id) AS member_count
       FROM org_custom_roles r WHERE r.organization_id = ? ORDER BY r.name`,
        orgId,
      )
    ).map((r) => ({
      id: r.id,
      name: r.name,
      permissions: parsePerms(r.permissions),
      member_count: r.member_count,
    })),

  async findRole(orgId: number, id: number): Promise<(RoleRow & { list: OrgPermission[] }) | undefined> {
    const row = await queryOne<RoleRow>(
      'SELECT * FROM org_custom_roles WHERE id = ? AND organization_id = ?',
      id,
      orgId,
    );
    return row && { ...row, list: parsePerms(row.permissions) };
  },

  createRole: async (orgId: number, input: z.infer<typeof orgRoleSchema>): Promise<number> =>
    (
      await execute(
        'INSERT INTO org_custom_roles(organization_id, name, permissions) VALUES (?,?,?)',
        orgId,
        input.name,
        JSON.stringify(input.permissions),
      )
    ).lastId,

  async updateRole(orgId: number, id: number, input: z.infer<typeof orgRoleSchema>): Promise<void> {
    if (!(await this.findRole(orgId, id))) notFound('Không tìm thấy vai trò');
    await execute(
      'UPDATE org_custom_roles SET name = ?, permissions = ? WHERE id = ?',
      input.name,
      JSON.stringify(input.permissions),
      id,
    );
  },

  async deleteRole(orgId: number, id: number): Promise<void> {
    if (!(await this.findRole(orgId, id))) notFound('Không tìm thấy vai trò');
    await transaction(async () => {
      await execute('UPDATE organization_members SET custom_role_id = NULL WHERE custom_role_id = ?', id);
      await execute('DELETE FROM org_custom_roles WHERE id = ?', id);
    });
  },

  venueIds: async (orgId: number, userId: number): Promise<number[]> =>
    (
      await queryAll<{ venue_id: number }>(
        'SELECT venue_id FROM member_venues WHERE organization_id = ? AND user_id = ?',
        orgId,
        userId,
      )
    ).map((r) => r.venue_id),

  customRoleId: async (orgId: number, userId: number): Promise<number | null> =>
    (
      await queryOne<{ id: number | null }>(
        'SELECT custom_role_id AS id FROM organization_members WHERE organization_id = ? AND user_id = ?',
        orgId,
        userId,
      )
    )?.id ?? null,

  /** Gán vai trò tuỳ chỉnh + cụm sân cho 1 thành viên */
  async setAccess(
    orgId: number,
    userId: number,
    input: z.infer<typeof memberAccessSchema>,
    orgVenueIds: number[],
  ): Promise<void> {
    if (input.custom_role_id !== null && !(await this.findRole(orgId, input.custom_role_id))) {
      badRequest('Vai trò không tồn tại');
    }
    const venues = input.venue_ids.filter((id) => orgVenueIds.includes(id));
    await transaction(async () => {
      await execute(
        'UPDATE organization_members SET custom_role_id = ? WHERE organization_id = ? AND user_id = ?',
        input.custom_role_id,
        orgId,
        userId,
      );
      await execute('DELETE FROM member_venues WHERE organization_id = ? AND user_id = ?', orgId, userId);
      for (const venueId of venues) {
        await execute(
          'INSERT INTO member_venues(organization_id, user_id, venue_id) VALUES (?,?,?)',
          orgId,
          userId,
          venueId,
        );
      }
    });
  },
};

/** Quyền thực tế + phạm vi cụm sân của 1 thành viên */
export async function resolveAccess(
  orgId: number,
  userId: number,
  role: OrgRole,
): Promise<{ permissions: OrgPermission[]; roleName: string; venueScope: number[] | null }> {
  const baseName = { owner: 'Chủ', manager: 'Quản lý', staff: 'Nhân viên' }[role];
  // chủ luôn toàn quyền trên mọi cụm sân
  if (role === 'owner') return { permissions: ALL, roleName: baseName, venueScope: null };
  const customId = await orgAccessRepository.customRoleId(orgId, userId);
  const custom = customId === null ? undefined : await orgAccessRepository.findRole(orgId, customId);
  const venues = await orgAccessRepository.venueIds(orgId, userId);
  return {
    // vai trò tuỳ chỉnh không bao giờ có quyền quản lý thành viên / gói dịch vụ của chủ
    permissions: custom ? custom.list.filter((p) => p !== 'members' && p !== 'billing') : ROLE_PRESETS[role],
    roleName: custom?.name ?? baseName,
    venueScope: venues.length ? venues : null,
  };
}
