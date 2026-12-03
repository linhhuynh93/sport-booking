/**
 * Phân quyền quản trị viên phụ.
 * users.admin_role_id = NULL → quản trị viên chính (toàn quyền, quản lý được các admin khác).
 * Mỗi API /admin/* được gắn với 1 quyền theo đoạn đường dẫn đầu tiên (mặc định chặn nếu không khai báo).
 */
import type {
  AdminAccessCatalog,
  AdminAccount,
  AdminPermission,
  AdminRole,
  PermissionDef,
} from '@sango/shared';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { execute, queryAll, queryOne, transaction } from '../../db/connection.js';
import { badRequest, forbidden, notFound } from '../../lib/errors.js';
import { idSchema, parse, phoneSchema, z } from '../../lib/validation.js';
import { currentUser } from '../../middleware/auth.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { usersRepository, type UserRow } from '../users/users.repository.js';

export const ADMIN_PERMISSIONS: PermissionDef<AdminPermission>[] = [
  { key: 'dashboard', group: 'Tổng quan', label: 'Tổng quan', description: 'Số liệu toàn sàn' },
  { key: 'revenue', group: 'Tài chính', label: 'Doanh thu sàn', description: 'Doanh thu theo nguồn, MRR' },
  {
    key: 'invoices',
    group: 'Tài chính',
    label: 'Xác nhận hoá đơn',
    description: 'Bấm "Đã nhận tiền", huỷ hoá đơn, đổi gói tổ chức',
  },
  { key: 'payouts', group: 'Tài chính', label: 'Đối soát', description: 'Đối soát & chốt kỳ với chủ sân' },
  {
    key: 'corporate',
    group: 'Tài chính',
    label: 'Doanh nghiệp B2B',
    description: 'Tài khoản công ty, nạp tiền',
  },
  { key: 'ads', group: 'Kinh doanh', label: 'Banner nhãn hàng', description: 'Hợp đồng banner' },
  { key: 'affiliate', group: 'Kinh doanh', label: 'Affiliate', description: 'Sản phẩm gợi ý theo môn' },
  { key: 'vouchers', group: 'Kinh doanh', label: 'Mã giảm giá', description: 'Voucher toàn sàn' },
  { key: 'orgs', group: 'Đối tác', label: 'Tổ chức', description: 'Xem, khoá/mở khoá tổ chức' },
  { key: 'venues', group: 'Đối tác', label: 'Duyệt cụm sân', description: 'Duyệt, từ chối, tạm ngưng' },
  { key: 'coaches', group: 'Đối tác', label: 'Huấn luyện viên', description: 'Duyệt hồ sơ HLV' },
  { key: 'users', group: 'Vận hành', label: 'Người dùng', description: 'Khoá/mở khoá, điểm uy tín' },
  { key: 'bookings', group: 'Vận hành', label: 'Đơn đặt', description: 'Tra cứu đơn toàn sàn' },
  { key: 'reviews', group: 'Vận hành', label: 'Đánh giá', description: 'Ẩn/hiện đánh giá' },
  { key: 'settings', group: 'Hệ thống', label: 'Cấu hình', description: 'Phí, hoa hồng, chính sách' },
  {
    key: 'features',
    group: 'Hệ thống',
    label: 'Bật/tắt chức năng',
    description: 'Mở chức năng theo giai đoạn',
  },
];
const ALL = ADMIN_PERMISSIONS.map((p) => p.key);

/** Đoạn đường dẫn đầu tiên sau /admin → quyền cần có. null = chỉ quản trị viên chính */
const ROUTE_PERMISSIONS: Record<string, AdminPermission | 'any' | null> = {
  badges: 'any',
  stats: 'dashboard',
  revenue: 'revenue',
  invoices: 'invoices',
  'payout-statements': 'payouts',
  payouts: 'payouts',
  corporate: 'corporate',
  ads: 'ads',
  affiliate: 'affiliate',
  vouchers: 'vouchers',
  orgs: 'orgs',
  venues: 'venues',
  coaches: 'coaches',
  users: 'users',
  bookings: 'bookings',
  reviews: 'reviews',
  settings: 'settings',
  features: 'features',
  access: null,
};

interface RoleRow {
  id: number;
  name: string;
  permissions: string;
}
const parsePerms = (json: string): AdminPermission[] => {
  const list = JSON.parse(json) as unknown;
  return Array.isArray(list)
    ? (list.filter((p) => ALL.includes(p as AdminPermission)) as AdminPermission[])
    : [];
};

/** Quyền của 1 admin: null = toàn quyền */
export async function adminPermissionsOf(
  user: Pick<UserRow, 'role' | 'admin_role_id'>,
): Promise<AdminPermission[] | null> {
  if (user.role !== 'admin' || user.admin_role_id == null) return null;
  const row = await queryOne<RoleRow>('SELECT * FROM admin_roles WHERE id = ?', user.admin_role_id);
  return row ? parsePerms(row.permissions) : [];
}

export const isSuperAdmin = (user: Pick<UserRow, 'role' | 'admin_role_id'>): boolean =>
  user.role === 'admin' && user.admin_role_id == null;

/** Middleware: kiểm tra quyền theo đường dẫn */
export async function adminRouteGuard(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const user = currentUser(req);
  const perms = await adminPermissionsOf(user);
  if (perms === null) {
    next();
    return;
  }
  const segment = req.path.split('/')[1] ?? '';
  // đổi gói tổ chức là thao tác tài chính
  const needed = segment === 'orgs' && req.path.endsWith('/plan') ? 'invoices' : ROUTE_PERMISSIONS[segment];
  if (needed === 'any') {
    next();
    return;
  }
  if (!needed || !perms.includes(needed)) forbidden('Vai trò quản trị của bạn không có quyền này');
  next();
}

const roleSchema = z.object({
  name: z.string().trim().min(2, 'Tên vai trò quá ngắn').max(40),
  permissions: z
    .array(z.enum(ALL as [AdminPermission, ...AdminPermission[]]))
    .min(1, 'Chọn ít nhất 1 quyền')
    .transform((list) => [...new Set(list)]),
});
const adminSchema = z.object({ admin_role_id: z.coerce.number().int().positive().nullable() });

const roles = async (): Promise<AdminRole[]> =>
  (
    await queryAll<RoleRow & { admin_count: number }>(
      `SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.admin_role_id = r.id AND u.role = 'admin') AS admin_count
     FROM admin_roles r ORDER BY r.name`,
    )
  ).map((r) => ({
    id: r.id,
    name: r.name,
    permissions: parsePerms(r.permissions),
    admin_count: r.admin_count,
  }));

const admins = async (): Promise<AdminAccount[]> =>
  await queryAll<AdminAccount>(
    `SELECT u.id, u.name, u.phone, u.admin_role_id, r.name AS role_name, u.status
     FROM users u LEFT JOIN admin_roles r ON r.id = u.admin_role_id
     WHERE u.role = 'admin' ORDER BY u.admin_role_id IS NOT NULL, u.name`,
  );

async function assertRole(id: number | null): Promise<void> {
  if (id !== null && !(await queryOne('SELECT 1 FROM admin_roles WHERE id = ?', id)))
    badRequest('Vai trò không tồn tại');
}

async function assertKeepsSuperAdmin(userId: number): Promise<void> {
  const target = await usersRepository.findById(userId);
  if (!target || !isSuperAdmin(target)) return;
  const n = (
    await queryOne<{ n: number }>(
      "SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND admin_role_id IS NULL AND status = 'active'",
    )
  )?.n;
  if ((n ?? 0) <= 1) badRequest('Cần giữ ít nhất 1 quản trị viên chính');
}

/** /api/admin/access/* – chỉ quản trị viên chính */
export const adminAccessRouter = Router();

adminAccessRouter.get('/access', async (_req, res) => {
  const catalog: AdminAccessCatalog = {
    permissions: ADMIN_PERMISSIONS,
    roles: await roles(),
    admins: await admins(),
  };
  res.json(catalog);
});

adminAccessRouter.post('/access/roles', async (req, res) => {
  const input = parse(roleSchema, req.body);
  res.json({
    id: (
      await execute(
        'INSERT INTO admin_roles(name, permissions) VALUES (?,?)',
        input.name,
        JSON.stringify(input.permissions),
      )
    ).lastId,
  });
});

adminAccessRouter.put('/access/roles/:id', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const input = parse(roleSchema, req.body);
  if (
    !(
      await execute(
        'UPDATE admin_roles SET name = ?, permissions = ? WHERE id = ?',
        input.name,
        JSON.stringify(input.permissions),
        id,
      )
    ).changes
  ) {
    notFound('Không tìm thấy vai trò');
  }
  res.json({ ok: true });
});

adminAccessRouter.delete('/access/roles/:id', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  if (await queryOne("SELECT 1 FROM users WHERE admin_role_id = ? AND role = 'admin'", id)) {
    badRequest('Vai trò đang được gán cho quản trị viên, hãy đổi vai trò của họ trước');
  }
  await execute('DELETE FROM admin_roles WHERE id = ?', id);
  res.json({ ok: true });
});

/** Cấp quyền quản trị cho tài khoản có sẵn (theo SĐT) */
adminAccessRouter.post('/access/admins', async (req, res) => {
  const { phone, admin_role_id } = parse(adminSchema.extend({ phone: phoneSchema }), req.body);
  const user = await usersRepository.findByPhone(phone);
  if (!user) badRequest('Số điện thoại chưa có tài khoản SanGo. Hãy nhờ người đó đăng ký trước.');
  if (user.role === 'admin') badRequest('Người này đã là quản trị viên');
  if (user.role === 'owner')
    badRequest('Tài khoản chủ sân không thể làm quản trị viên, hãy dùng tài khoản khác');
  await assertRole(admin_role_id);
  await execute("UPDATE users SET role = 'admin', admin_role_id = ? WHERE id = ?", admin_role_id, user.id);
  await notificationsService.notify(
    user.id,
    '🛡️ Bạn được cấp quyền quản trị SanGo',
    'Đăng nhập trang quản trị để bắt đầu.',
    '/',
  );
  res.json({ ok: true });
});

adminAccessRouter.put('/access/admins/:id', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const { admin_role_id } = parse(adminSchema, req.body);
  const target = await usersRepository.findById(id);
  if (target?.role !== 'admin') return notFound('Không tìm thấy quản trị viên');
  await assertRole(admin_role_id);
  if (admin_role_id !== null) await assertKeepsSuperAdmin(id);
  await execute('UPDATE users SET admin_role_id = ? WHERE id = ?', admin_role_id, id);
  res.json({ ok: true });
});

/** Thu hồi quyền quản trị → về tài khoản người chơi */
adminAccessRouter.delete('/access/admins/:id', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  if (id === currentUser(req).id) badRequest('Không thể tự thu hồi quyền của chính mình');
  await assertKeepsSuperAdmin(id);
  await transaction(async () => {
    await execute(
      "UPDATE users SET role = 'player', admin_role_id = NULL WHERE id = ? AND role = 'admin'",
      id,
    );
    await usersRepository.deleteSessionsOf(id);
  });
  res.json({ ok: true });
});
