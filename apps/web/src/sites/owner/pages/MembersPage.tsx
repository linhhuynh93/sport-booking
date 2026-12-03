import type { AddMemberInput, OrgMember, OrgRole } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '@/shared/auth/AuthProvider';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { formatDate } from '@/shared/lib/date';
import { Badge, type Tone } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Select, TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { ownerApi, ownerKeys } from '../api';
import { UpgradeHint } from '../components/UpgradeHint';
import { useOrg } from '../org/OrgProvider';
import { ROLE_HINT, ROLE_LABEL } from '../org/permissions';
import { CustomRolesCard, MemberAccessModal } from '../components/AccessPanel';
import { useOwnerVenues } from '../components/useOwnerVenues';

const ROLES: OrgRole[] = ['owner', 'manager', 'staff'];
const ROLE_TONE: Record<OrgRole, Tone> = { owner: 'green', manager: 'blue', staff: 'gray' };

export function MembersPage() {
  const { user } = useAuth();
  const { can } = useOrg();
  const editable = can('members');
  const confirm = useConfirm();
  const [removing, setRemoving] = useState<OrgMember | null>(null);
  const [access, setAccess] = useState<OrgMember | null>(null);
  const { venues } = useOwnerVenues();
  const venueName = (id: number): string => venues.find((v) => v.id === id)?.name ?? `#${String(id)}`;
  const { data = [], isLoading } = useQuery({ queryKey: ownerKeys.members, queryFn: ownerApi.members });
  const org = useQuery({ queryKey: ownerKeys.org, queryFn: ownerApi.org });
  const setRole = useApiMutation(
    ({ userId, role }: { userId: number; role: OrgRole }) => ownerApi.setMemberRole(userId, role),
    { success: 'Đã đổi vai trò', invalidate: [ownerKeys.members] },
  );
  const remove = useApiMutation((userId: number) => ownerApi.removeMember(userId), {
    success: 'Đã xoá khỏi tổ chức',
    invalidate: [ownerKeys.members],
  });

  return (
    <>
      <PageHeader title="Thành viên" />
      {editable && <AddMemberCard />}
      {editable && org.data?.plan === 'free' && data.length >= 3 && (
        <UpgradeHint cta="Nâng cấp">
          Gói Miễn phí cho tối đa <b>3 thành viên</b>. Nâng cấp Pro để thêm tới 15 người (quản lý, nhân viên
          trực quầy).
        </UpgradeHint>
      )}
      <div className="card">
        {isLoading && <Loading />}
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Thành viên</th>
                <th>Vai trò</th>
                <th>Quyền chi tiết & cụm sân</th>
                <th>Tham gia</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((m) => (
                <tr key={m.user_id}>
                  <td>
                    <b>{m.name}</b> {m.user_id === user?.id && <span className="tiny faint">(bạn)</span>}
                    <div className="tiny faint">{m.phone}</div>
                  </td>
                  <td>
                    {editable ? (
                      <Select
                        value={m.role}
                        style={{ width: 'auto' }}
                        onChange={(e) => {
                          const role = e.target.value as OrgRole;
                          void confirm({
                            title: `Đổi vai trò của ${m.name}?`,
                            message: (
                              <>
                                {ROLE_LABEL[m.role]} → <b>{ROLE_LABEL[role]}</b>. {ROLE_HINT[role]}
                              </>
                            ),
                            confirmText: 'Đổi vai trò',
                            danger: role === 'owner',
                          }).then((ok) => {
                            if (ok) setRole.mutate({ userId: m.user_id, role });
                          });
                        }}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABEL[r]}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Badge tone={ROLE_TONE[m.role]}>{ROLE_LABEL[m.role]}</Badge>
                    )}
                  </td>
                  <td className="small" style={{ minWidth: 200 }}>
                    {m.role === 'owner' ? (
                      <span className="faint">Toàn quyền · mọi cụm sân</span>
                    ) : (
                      <>
                        {m.custom_role_name ? (
                          <Badge tone="blue">{m.custom_role_name}</Badge>
                        ) : (
                          <span className="faint">Mặc định theo vai trò</span>
                        )}
                        <div className="tiny faint" style={{ marginTop: 3 }}>
                          {m.venue_ids.length ? m.venue_ids.map(venueName).join(', ') : 'Mọi cụm sân'}
                        </div>
                        {editable && (
                          <Button
                            size="sm"
                            variant="ghost"
                            style={{ paddingLeft: 0 }}
                            onClick={() => {
                              setAccess(m);
                            }}
                          >
                            Phân quyền
                          </Button>
                        )}
                      </>
                    )}
                  </td>
                  <td>{formatDate(m.created_at)}</td>
                  <td className="right">
                    {editable && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setRemoving(m);
                        }}
                      >
                        Xoá
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card small muted">
        {ROLES.map((r) => (
          <div key={r} className="list-row">
            <Badge tone={ROLE_TONE[r]}>{ROLE_LABEL[r]}</Badge> {ROLE_HINT[r]}
          </div>
        ))}
      </div>
      {editable && <CustomRolesCard />}
      {access && (
        <MemberAccessModal
          member={access}
          onClose={() => {
            setAccess(null);
          }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title={`Xoá ${removing.name} khỏi tổ chức?`}
          message="Người này sẽ không truy cập được trang quản lý của tổ chức nữa."
          confirmText="Xoá"
          danger
          onConfirm={() => remove.mutateAsync(removing.user_id)}
          onClose={() => {
            setRemoving(null);
          }}
        />
      )}
    </>
  );
}

function AddMemberCard() {
  const [form, setForm] = useState<AddMemberInput>({ phone: '', role: 'staff' });
  const add = useApiMutation(() => ownerApi.addMember(form), {
    success: 'Đã thêm thành viên',
    invalidate: [ownerKeys.members],
    onSuccess: () => {
      setForm({ ...form, phone: '' });
    },
  });
  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <h3>Thêm thành viên</h3>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <Field label="Số điện thoại tài khoản SanGo">
          <TextInput
            inputMode="tel"
            value={form.phone}
            placeholder="09xxxxxxxx"
            onChange={(e) => {
              setForm({ ...form, phone: e.target.value });
            }}
          />
        </Field>
        <Field label="Vai trò">
          <Select
            value={form.role}
            onChange={(e) => {
              setForm({ ...form, role: e.target.value as OrgRole });
            }}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </Select>
        </Field>
        <Button type="submit" loading={add.isPending} style={{ marginBottom: 14 }}>
          Thêm
        </Button>
      </div>
      <p className="tiny faint" style={{ margin: 0 }}>
        {ROLE_HINT[form.role]}
      </p>
    </form>
  );
}
