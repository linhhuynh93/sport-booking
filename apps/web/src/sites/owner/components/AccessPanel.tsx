/** Phân quyền chi tiết trong tổ chức: vai trò tuỳ chỉnh + giao quyền/cụm sân cho từng thành viên */
import type {
  OrgCustomRole,
  OrgMember,
  OrgPermission,
  OrgPermissionCatalog,
  OrgRoleInput,
} from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { Field, Select, TextInput } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { ownerApi, ownerKeys } from '../api';
import { useOwnerVenues } from './useOwnerVenues';

/** Quyền chỉ chủ tổ chức có (không giao cho vai trò tuỳ chỉnh) */
const OWNER_ONLY: OrgPermission[] = ['members', 'billing'];

/** Nhóm các quyền theo group để hiển thị checkbox */
function groupBy(catalog: OrgPermissionCatalog): [string, OrgPermissionCatalog['permissions']][] {
  const groups = new Map<string, OrgPermissionCatalog['permissions']>();
  for (const p of catalog.permissions) {
    if (OWNER_ONLY.includes(p.key)) continue;
    groups.set(p.group, [...(groups.get(p.group) ?? []), p]);
  }
  return [...groups];
}

export function useCatalog() {
  return useQuery({ queryKey: ownerKeys.catalog, queryFn: ownerApi.permissionCatalog });
}

/** Danh sách vai trò tuỳ chỉnh + tạo/sửa/xoá */
export function CustomRolesCard() {
  const catalog = useCatalog();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<OrgCustomRole | 'new' | null>(null);
  const remove = useApiMutation((id: number) => ownerApi.deleteRole(id), {
    success: 'Đã xoá vai trò',
    invalidate: [ownerKeys.catalog, ownerKeys.members],
  });
  const roles = catalog.data?.roles ?? [];
  const labelOf = (key: OrgPermission): string =>
    catalog.data?.permissions.find((p) => p.key === key)?.label ?? key;

  return (
    <div className="card">
      <div className="row between" style={{ marginBottom: 8 }}>
        <h3 style={{ margin: 0 }} className="icon-text">
          <ShieldCheck size={18} /> Vai trò tuỳ chỉnh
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
      <p className="small muted" style={{ marginTop: 0 }}>
        Chia nhỏ quyền cho từng vị trí (VD: thu ngân chỉ nhận khách & thu tiền, kế toán chỉ xem doanh thu &
        đối soát). Gán vai trò và cụm sân cho từng người ở bảng thành viên.
      </p>
      {roles.length === 0 && <p className="small faint">Chưa có vai trò tuỳ chỉnh nào.</p>}
      {roles.map((r) => (
        <div key={r.id} className="list-row split" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <b>{r.name}</b> <span className="tiny faint">· {r.member_count} người</span>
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
                    r.member_count > 0
                      ? `${String(r.member_count)} thành viên đang dùng vai trò này sẽ quay về quyền mặc định của vai trò gốc.`
                      : 'Vai trò chưa gán cho ai.',
                  confirmText: 'Xoá vai trò',
                  danger: true,
                }).then((ok) => {
                  if (ok) remove.mutate(r.id);
                });
              }}
            >
              <Trash2 size={15} />
            </Button>
          </div>
        </div>
      ))}
      {editing && catalog.data && (
        <RoleFormModal
          catalog={catalog.data}
          role={editing === 'new' ? undefined : editing}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function RoleFormModal({
  catalog,
  role,
  onClose,
}: {
  catalog: OrgPermissionCatalog;
  role?: OrgCustomRole;
  onClose: () => void;
}) {
  const [form, setForm] = useState<OrgRoleInput>({
    name: role?.name ?? '',
    permissions: role?.permissions ?? catalog.presets.staff,
  });
  const save = useApiMutation(
    async () => {
      if (role) await ownerApi.updateRole(role.id, form);
      else await ownerApi.createRole(form);
    },
    {
      success: role ? 'Đã lưu vai trò' : 'Đã tạo vai trò',
      invalidate: [ownerKeys.catalog, ownerKeys.members],
      onSuccess: onClose,
    },
  );
  const toggle = (key: OrgPermission): void => {
    const has = form.permissions.includes(key);
    setForm({
      ...form,
      permissions: has ? form.permissions.filter((p) => p !== key) : [...form.permissions, key],
    });
  };
  const preset = (key: 'manager' | 'staff'): void => {
    setForm({ ...form, permissions: catalog.presets[key].filter((p) => !OWNER_ONLY.includes(p)) });
  };

  return (
    <Modal
      title={role ? `Sửa vai trò: ${role.name}` : 'Tạo vai trò tuỳ chỉnh'}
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
          value={form.name}
          placeholder="VD: Thu ngân, Kế toán, Trưởng ca"
          onChange={(e) => {
            setForm({ ...form, name: e.target.value });
          }}
        />
      </Field>
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="small muted">Bắt đầu từ:</span>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            preset('staff');
          }}
        >
          Quyền Nhân viên
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            preset('manager');
          }}
        >
          Quyền Quản lý
        </Button>
      </div>
      <div className="grid grid-3" style={{ gap: 14 }}>
        {groupBy(catalog).map(([group, perms]) => (
          <div key={group}>
            <div className="eyebrow-plain">{group}</div>
            {perms.map((p) => (
              <label key={p.key} className="check-row">
                <input
                  type="checkbox"
                  checked={form.permissions.includes(p.key)}
                  onChange={() => {
                    toggle(p.key);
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
        Quản lý thành viên và mua gói dịch vụ luôn chỉ dành cho Chủ tổ chức.
      </p>
    </Modal>
  );
}

/** Giao vai trò tuỳ chỉnh + cụm sân cho 1 thành viên */
export function MemberAccessModal({ member, onClose }: { member: OrgMember; onClose: () => void }) {
  const catalog = useCatalog();
  const { venues } = useOwnerVenues();
  const [roleId, setRoleId] = useState<number | null>(member.custom_role_id);
  const [venueIds, setVenueIds] = useState<number[]>(member.venue_ids);
  const save = useApiMutation(
    () => ownerApi.setMemberAccess(member.user_id, { custom_role_id: roleId, venue_ids: venueIds }),
    {
      success: `Đã cập nhật quyền của ${member.name}`,
      invalidate: [ownerKeys.members, ownerKeys.catalog],
      onSuccess: onClose,
    },
  );
  const roles = catalog.data?.roles ?? [];
  const selected = roles.find((r) => r.id === roleId);
  const defaultPerms = catalog.data?.presets[member.role] ?? [];
  const effective = selected?.permissions ?? defaultPerms;
  const labelOf = (key: OrgPermission): string =>
    catalog.data?.permissions.find((p) => p.key === key)?.label ?? key;

  return (
    <Modal
      title={`Phân quyền: ${member.name}`}
      onClose={onClose}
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
            Lưu phân quyền
          </Button>
        </>
      }
    >
      <Field label="Vai trò" hint="Mặc định dùng quyền của vai trò gốc (Quản lý / Nhân viên)">
        <Select
          value={roleId ?? ''}
          onChange={(e) => {
            setRoleId(e.target.value ? Number(e.target.value) : null);
          }}
        >
          <option value="">
            Mặc định theo vai trò {member.role === 'manager' ? 'Quản lý' : 'Nhân viên'}
          </option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="card flat" style={{ background: 'var(--bg)', border: 'none', marginBottom: 14 }}>
        <div className="tiny faint" style={{ marginBottom: 6 }}>
          Quyền thực tế
        </div>
        <div className="row" style={{ gap: 6 }}>
          {effective
            .filter((p) => !OWNER_ONLY.includes(p))
            .map((p) => (
              <Badge key={p} tone="blue">
                {labelOf(p)}
              </Badge>
            ))}
        </div>
      </div>
      <label>Cụm sân được làm việc</label>
      <p className="tiny faint" style={{ marginTop: 0 }}>
        Không chọn cụm nào = được làm việc trên mọi cụm sân của tổ chức.
      </p>
      {venues.map((v) => (
        <label key={v.id} className="check-row">
          <input
            type="checkbox"
            checked={venueIds.includes(v.id)}
            onChange={() => {
              setVenueIds(
                venueIds.includes(v.id) ? venueIds.filter((id) => id !== v.id) : [...venueIds, v.id],
              );
            }}
          />
          <span>
            <b>{v.name}</b> <span className="tiny faint">· {v.district}</span>
          </span>
        </label>
      ))}
    </Modal>
  );
}
