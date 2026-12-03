import { Gem } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useOrg } from '../org/OrgProvider';

/** Gợi ý nâng cấp gói – chỉ hiện với chủ tổ chức (người có quyền mua gói) */
export function UpgradeHint({ children, cta = 'Xem gói' }: { children: ReactNode; cta?: string }) {
  const { can } = useOrg();
  if (!can('billing')) return null;
  return (
    <div className="upsell">
      <Gem size={20} />
      <div className="grow">{children}</div>
      <Link to="/billing" className="btn sm">
        {cta}
      </Link>
    </div>
  );
}
