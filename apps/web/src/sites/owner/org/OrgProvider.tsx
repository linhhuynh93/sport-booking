import type { MyOrg, OrgDetail, OrgRole } from '@sango/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { orgStorage } from '@/shared/api/http';
import { FullPageSpinner } from '@/shared/ui/Spinner';
import { ownerApi, ownerKeys } from '../api';
import type { Permission } from './permissions';
import { CreateOrgScreen } from './CreateOrgScreen';

interface OrgContextValue {
  orgs: MyOrg[];
  org: MyOrg;
  role: OrgRole;
  /** Chi tiết tổ chức + quyền thực tế của người dùng */
  detail: OrgDetail;
  can: (permission: Permission) => boolean;
  switchOrg: (id: number) => void;
}

const OrgContext = createContext<OrgContextValue | null>(null);

/** Chọn tổ chức đang làm việc; mọi API /owner/* gửi kèm id tổ chức này */
export function OrgProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: orgs, isLoading } = useQuery({ queryKey: ownerKeys.orgs, queryFn: ownerApi.orgs });
  const [selectedId, setSelectedId] = useState(orgStorage.get());

  const org = orgs?.find((o) => o.id === selectedId) ?? orgs?.[0];
  if (org && org.id !== orgStorage.get()) orgStorage.set(org.id);
  // quyền chi tiết do server tính (vai trò có sẵn / tuỳ chỉnh + cụm sân được giao)
  const detail = useQuery({ queryKey: [...ownerKeys.org, org?.id], queryFn: ownerApi.org, enabled: !!org });

  const value = useMemo<OrgContextValue | null>(() => {
    if (!org || !orgs || !detail.data) return null;
    const permissions = new Set(detail.data.permissions);
    return {
      orgs,
      org,
      role: org.role,
      detail: detail.data,
      can: (permission) => permissions.has(permission),
      switchOrg: (id) => {
        orgStorage.set(id);
        setSelectedId(id);
        // dữ liệu tổ chức cũ không còn đúng
        queryClient.removeQueries({ queryKey: ownerKeys.all });
        void navigate('/');
      },
    };
  }, [org, orgs, detail.data, queryClient, navigate]);

  if (isLoading || (org && detail.isLoading)) return <FullPageSpinner />;
  if (!value) return <CreateOrgScreen />;
  return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>;
}

export function useOrg(): OrgContextValue {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error('useOrg phải dùng bên trong <OrgProvider>');
  return ctx;
}
