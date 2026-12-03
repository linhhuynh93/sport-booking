import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useOrg } from './OrgProvider';
import type { Permission } from './permissions';

export function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can } = useOrg();
  if (can(permission)) return children;
  return <EmptyState icon={Lock} text="Vai trò của bạn trong tổ chức không có quyền xem trang này" />;
}
