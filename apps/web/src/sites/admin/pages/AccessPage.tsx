/** Phân quyền quản trị: vai trò admin phụ + danh sách tài khoản quản trị (chỉ quản trị viên chính) */
import type { AdminAccessCatalog, AdminPermission, AdminRole } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/shared/auth/AuthProvider';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Field, Select, TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { Modal } from '@/shared/ui/Modal';
import { adminApi, adminKeys } from '../api';

const invalidate = [adminKeys.access];

export function AccessPage() {
  const { adminPermissions } = useAuth();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<AdminRole | 'new' | null>(null);
  const [adding, setAdding] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: adminKeys.access,
    queryFn: adminApi.access,
    enabled: adminPermissions === null,
  });
  const removeRole = useApiMutation((id: number) => adminApi.deleteAdminRole(id), {
    success: 'Đã xoá vai trò',
    invalidate,
  });
  const setRole = useApiMutation(
    ({ id, roleId }: { id: number; roleId: number | null }) => adminApi.setAdminRole(id, roleId),
    { success: 'Đã đổi vai trò', invalidate },
  );
  const revoke = useApiMutation((id: number) => adminApi.revokeAdmin(id), {
    success: 'Đã thu hồi quyền quản trị',
    invalidate,
  });

  if (adminPermissions !== null) {
    return <EmptyState icon={ShieldCheck} text="Chỉ quản trị viên chính được phân quyền quản trị" />;
  }
  if (isLoading || !data) return <Loading />;
  const labelOf = (key: AdminPermission): string => data.permissions.find((p) => p.key === key)?.label ?? key;

  return (
    <>
      <PageHeader
        title="Phân quyền quản trị"
        sub="Tạo vai trò cho quản trị viên phụ (CSKH, kế toán, kiểm duyệt…) – mỗi người chỉ thấy đúng phần việc của mình."
      />
      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="row between" style={{ marginBottom: 8 }}>
            <h3 style={{ margin: 0 }} className="icon-text">
              <ShieldCheck size={18} /> Vai trò
            </h3>
            <Button
              size="sm"
              onClick={() => {
                setEditing('new');
              }}
            >
              <Plus size={15} /> Tạo vai trò
            </Button>
          </div>
          {data.roles.length === 0 && <p className="small faint">Chưa có vai trò nào.</p>}
          {data.roles.map((r) => (
            <div key={r.id} className="list-row split" style={{ alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <b>{r.name}</b> <span className="tiny faint">· {r.admin_count} người</span>
                <div className="tiny muted" style={{ marginTop: 4 }}>
                  {r.permissions.map(labelOf).join(' · ')}
                </div>
              </div>
              <div className="row nowrap">
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Sửa"
                  onClick={() => {
                    setEditing(r);
                  }}
                >
                  <Pencil size={15} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Xoá"
                  onClick={() => {
                    void confirm({
                      title: `Xoá vai trò "${r.name}"?`,
                      message:
                        r.admin_count > 0
                          ? 'Vai trò đang có người dùng – hãy chuyển họ sang vai trò khác trước.'
                          : 'Vai trò chưa gán cho ai.',
                      confirmText: 'Xoá vai trò',
                      danger: true,
                    }).then((ok) => {
                      if (ok) removeRole.mutate(r.id);
                    });
                  }}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="row between" style={{ marginBottom: 8 }}>
            <h3 style={{ margin: 0 }}>Tài khoản quản trị</h3>
            <Button
              size="sm"
              onClick={() => {
                setAdding(true);
              }}
            >
              <UserPlus size={15} /> Thêm
            </Button>
          </div>
          {data.admins.map((a) => (
            <div key={a.id} className="list-row split">
              <div style={{ flex: 1 }}>
                <b>{a.name}</b> <span className="tiny faint">· {a.phone}</span>
                {a.status !== 'active' && (
                  <>
                    {' '}
                    <Badge tone="red">Đã khoá</Badge>
                  </>
                )}
              </div>
              <Select
                style={{ width: 'auto' }}
                aria-label={`Vai trò của ${a.name}`}
                value={a.admin_role_id ?? ''}
                onChange={(e) => {
                  const roleId = e.target.value ? Number(e.target.value) : null;
                  const name = roleId ? data.roles.find((r) => r.id === roleId)?.name : 'Quản trị viên chính';
                  void confirm({
                    title: `Đổi vai trò của ${a.name}?`,
                    message: `Vai trò mới: ${name ?? ''}.${roleId === null ? ' Người này sẽ có toàn quyền.' : ''}`,
                    confirmText: 'Đổi vai trò',
                  }).then((ok) => {
                    if (ok) setRole.mutate({ id: a.id, roleId });
                  });
                }}
              >
                <option value="">Quản trị viên chính (toàn quyền)</option>
                {data.roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </Select>
              <Button
                size="sm"
                variant="ghost"
                aria-label="Thu hồi"
                onClick={() => {
                  void confirm({
                    title: `Thu hồi quyền quản trị của ${a.name}?`,
                    message: 'Tài khoản trở về người chơi thường, không vào được trang quản trị nữa.',
                    confirmText: 'Thu hồi',
                    danger: true,
                  }).then((ok) => {
                    if (ok) revoke.mutate(a.id);
                  });
                }}
              >
                <Trash2 size={15} />
              </Button>
            </div>
          ))}
          <p className="tiny faint" style={{ marginBottom: 0 }}>
            Luôn giữ ít nhất 1 quản trị viên chính. Chỉ quản trị viên chính mới khoá được tài khoản quản trị
            và đăng nhập thay tổ chức.
          </p>
        </div>
      </div>
      {editing && (
        <AdminRoleModal
          catalog={data}
          role={editing === 'new' ? undefined : editing}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
      {adding && (
        <AddAdminModal
          catalog={data}
          onClose={() => {
            setAdding(false);
          }}
        />
      )}
    </>
  );
}

function AdminRoleModal({
  catalog,
  role,
  onClose,
}: {
  catalog: AdminAccessCatalog;
  role?: AdminRole;
  onClose: () => void;
}) {
  const [name, setName] = useState(role?.name ?? '');
  const [perms, setPerms] = useState<AdminPermission[]>(role?.permissions ?? ['dashboard']);
  const save = useApiMutation(
    async () => {
      const input = { name, permissions: perms };
      if (role) await adminApi.updateAdminRole(role.id, input);
      else await adminApi.createAdminRole(input);
    },
    { success: 'Đã lưu vai trò', invalidate, onSuccess: onClose },
  );
  const groups = new Map<string, AdminAccessCatalog['permissions']>();
  for (const p of catalog.permissions) groups.set(p.group, [...(groups.get(p.group) ?? []), p]);

  return (
    <Modal
      title={role ? `Sửa vai trò: ${role.name}` : 'Tạo vai trò quản trị'}
      onClose={onClose}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button
            loading={save.isPending}
            onClick={() => {
              save.mutate();
            }}
          >
            Lưu vai trò
          </Button>
        </>
      }
    >
      <Field label="Tên vai trò">
        <TextInput
          value={name}
          placeholder="VD: Chăm sóc khách hàng, Kế toán, Kiểm duyệt"
          onChange={(e) => {
            setName(e.target.value);
          }}
        />
      </Field>
      <div className="grid grid-3" style={{ gap: 14 }}>
        {[...groups].map(([group, list]) => (
          <div key={group}>
            <div className="eyebrow-plain">{group}</div>
            {list.map((p) => (
              <label key={p.key} className="check-row">
                <input
                  type="checkbox"
                  checked={perms.includes(p.key)}
                  onChange={() => {
                    setPerms(perms.includes(p.key) ? perms.filter((k) => k !== p.key) : [...perms, p.key]);
                  }}
                />
                <span>
                  <b>{p.label}</b>
                  <br />
                  <span className="tiny faint">{p.description}</span>
                </span>
              </label>
            ))}
          </div>
        ))}
      </div>
      <p className="tiny faint" style={{ marginBottom: 0 }}>
        Phân quyền quản trị luôn chỉ dành cho quản trị viên chính.
      </p>
    </Modal>
  );
}

function AddAdminModal({ catalog, onClose }: { catalog: AdminAccessCatalog; onClose: () => void }) {
  const confirm = useConfirm();
  const [phone, setPhone] = useState('');
  const [roleId, setRoleId] = useState<number | null>(catalog.roles[0]?.id ?? null);
  const add = useApiMutation(() => adminApi.addAdmin(phone, roleId), {
    success: 'Đã cấp quyền quản trị',
    invalidate,
    onSuccess: onClose,
  });
  return (
    <Modal
      title="Thêm quản trị viên"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Huỷ
          </Button>
          <Button
            loading={add.isPending}
            onClick={() => {
              void confirm({
                title: `Cấp quyền quản trị cho ${phone}?`,
                message:
                  roleId === null
                    ? 'Người này sẽ là quản trị viên chính với TOÀN QUYỀN.'
                    : `Vai trò: ${catalog.roles.find((r) => r.id === roleId)?.name ?? ''}.`,
                confirmText: 'Cấp quyền',
                danger: roleId === null,
              }).then((ok) => {
                if (ok) add.mutate();
              });
            }}
          >
            Cấp quyền
          </Button>
        </>
      }
    >
      <Field label="SĐT tài khoản" hint="Người này cần đăng ký tài khoản SanGo trước">
        <TextInput
          inputMode="tel"
          value={phone}
          placeholder="09xxxxxxxx"
          onChange={(e) => {
            setPhone(e.target.value);
          }}
        />
      </Field>
      <Field label="Vai trò">
        <Select
          value={roleId ?? ''}
          onChange={(e) => {
            setRoleId(e.target.value ? Number(e.target.value) : null);
          }}
        >
          {catalog.roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
          <option value="">Quản trị viên chính (toàn quyền)</option>
        </Select>
      </Field>
    </Modal>
  );
}
