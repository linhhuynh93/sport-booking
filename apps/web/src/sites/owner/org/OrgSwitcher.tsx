import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '@/shared/auth/AuthProvider';
import { Select } from '@/shared/ui/Field';
import { OrgMark } from '@/shared/ui/OrgMark';
import { ownerApi, ownerKeys } from '../api';
import { CreateOrgModal } from './CreateOrgScreen';
import { useOrg } from './OrgProvider';
import { PLAN_LABEL, ROLE_LABEL } from './permissions';

const NEW = 'new';

/** Tổ chức đang làm việc (đầu thanh menu): tên, gói, vai trò, đổi tổ chức */
export function OrgSwitcher() {
  const { user } = useAuth();
  const { orgs, org, role, switchOrg } = useOrg();
  const detail = useQuery({ queryKey: ownerKeys.org, queryFn: ownerApi.org });
  const [creating, setCreating] = useState(false);
  const canCreate = user?.role === 'owner' || user?.role === 'admin';
  const plan = detail.data?.plan;

  return (
    <div className="org-switcher">
      <div className="row nowrap" style={{ gap: 10 }}>
        <OrgMark name={org.name} color={org.brand_color} />
        <div className="grow" style={{ lineHeight: 1.3 }}>
          <b
            className="small"
            style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {org.name}
          </b>
          <span className="tiny faint">
            {ROLE_LABEL[role]}
            {plan && ` · Gói ${PLAN_LABEL[plan]}`}
          </span>
        </div>
      </div>
      {(orgs.length > 1 || canCreate) && (
        <Select
          value={org.id}
          aria-label="Đổi tổ chức"
          onChange={(e) => {
            if (e.target.value === NEW) setCreating(true);
            else switchOrg(Number(e.target.value));
          }}
        >
          {orgs.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
              {o.status === 'suspended' ? ' (bị khoá)' : ''}
            </option>
          ))}
          {canCreate && <option value={NEW}>+ Tạo tổ chức mới…</option>}
        </Select>
      )}
      {creating && (
        <CreateOrgModal
          onClose={() => {
            setCreating(false);
          }}
        />
      )}
    </div>
  );
}
