import type { AdminUser, Role } from '@sango/shared';
import { Users } from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useAuth } from '@/shared/auth/AuthProvider';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { formatDate } from '@/shared/lib/date';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Select, TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { adminApi, adminKeys } from '../api';

const ROLE_LABEL: Record<Role, string> = { player: 'Người chơi', owner: 'Chủ sân', admin: 'Quản trị' };

export function UsersPage() {
  const confirm = useConfirm();
  const { user: me } = useAuth();
  const [query, setQuery] = useState<{ role?: Role; q?: string }>({});
  const { data = [], isLoading } = useQuery({
    queryKey: adminKeys.users(query),
    queryFn: () => adminApi.users(query),
    placeholderData: keepPreviousData,
  });
  const update = useApiMutation(
    ({ user, reputation }: { user: AdminUser; reputation: number }) =>
      adminApi.setUserStatus(user.id, user.status, reputation),
    { success: 'Đã cập nhật', invalidate: [adminKeys.usersAll] },
  );
  const toggleLock = useApiMutation(
    (user: AdminUser) => adminApi.setUserStatus(user.id, user.status === 'active' ? 'locked' : 'active'),
    { success: 'Đã cập nhật tài khoản', invalidate: [adminKeys.usersAll] },
  );

  return (
    <>
      <PageHeader title="Người dùng" />
      <div className="card">
        <div className="row" style={{ marginBottom: 12 }}>
          <Select
            value={query.role ?? ''}
            style={{ width: 'auto' }}
            onChange={(e) => {
              setQuery({ ...query, role: (e.target.value || undefined) as Role | undefined });
            }}
          >
            <option value="">Mọi vai trò</option>
            {Object.entries(ROLE_LABEL).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
          <TextInput
            placeholder="Tên hoặc số điện thoại…"
            style={{ width: 240 }}
            value={query.q ?? ''}
            onChange={(e) => {
              setQuery({ ...query, q: e.target.value || undefined });
            }}
          />
        </div>
        {isLoading && <Loading />}
        {!isLoading && data.length === 0 && <EmptyState icon={Users} text="Không tìm thấy người dùng" />}
        {data.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Người dùng</th>
                  <th>Vai trò</th>
                  <th className="right">Đơn</th>
                  <th className="right">Uy tín</th>
                  <th>Tham gia</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <b>{u.name}</b>
                      <div className="tiny faint">
                        {u.phone}
                        {u.email ? ` · ${u.email}` : ''}
                      </div>
                    </td>
                    <td>
                      {ROLE_LABEL[u.role]}
                      {u.role === 'owner' && <div className="tiny faint">{u.venues} cụm sân</div>}
                    </td>
                    <td className="right num">
                      {u.bookings}
                      {u.no_show > 0 && (
                        <div className="tiny" style={{ color: 'var(--danger)' }}>
                          {u.no_show} bỏ sân
                        </div>
                      )}
                    </td>
                    <td className="right num">
                      <span style={{ color: u.reputation < 70 ? 'var(--danger)' : undefined }}>
                        {u.reputation}
                      </span>
                      {u.reputation < 100 && u.role === 'player' && (
                        <div>
                          <button
                            type="button"
                            className="link-btn tiny"
                            onClick={() => {
                              void confirm({
                                title: `Khôi phục uy tín cho ${u.name}?`,
                                message: `Điểm uy tín ${String(u.reputation)} → 100. Người chơi được đặt sân bình thường trở lại.`,
                                confirmText: 'Khôi phục',
                              }).then((ok) => {
                                if (ok) update.mutate({ user: u, reputation: 100 });
                              });
                            }}
                          >
                            Khôi phục
                          </button>
                        </div>
                      )}
                    </td>
                    <td>{formatDate(u.created_at)}</td>
                    <td>
                      {u.status === 'active' ? (
                        <Badge tone="green">Hoạt động</Badge>
                      ) : (
                        <Badge tone="red">Đã khoá</Badge>
                      )}
                    </td>
                    <td className="right">
                      {u.id !== me?.id && u.role !== 'admin' && (
                        <Button
                          size="sm"
                          variant={u.status === 'active' ? 'ghost' : 'secondary'}
                          onClick={() => {
                            void confirm(
                              u.status === 'active'
                                ? {
                                    title: `Khoá tài khoản ${u.name}?`,
                                    message:
                                      'Người dùng bị đăng xuất và không đăng nhập được cho tới khi mở khoá.',
                                    confirmText: 'Khoá tài khoản',
                                    danger: true,
                                  }
                                : {
                                    title: `Mở khoá ${u.name}?`,
                                    message: 'Người dùng đăng nhập và đặt sân lại được ngay.',
                                    confirmText: 'Mở khoá',
                                  },
                            ).then((ok) => {
                              if (ok) toggleLock.mutate(u);
                            });
                          }}
                        >
                          {u.status === 'active' ? 'Khoá' : 'Mở khoá'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
