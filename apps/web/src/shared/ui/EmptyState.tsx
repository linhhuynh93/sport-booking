import { Inbox, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({
  icon: Icon = Inbox,
  text,
  children,
}: {
  icon?: LucideIcon;
  text: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="big">
        <Icon size={24} strokeWidth={1.75} />
      </div>
      <div>{text}</div>
      {children && <div style={{ marginTop: 14 }}>{children}</div>}
    </div>
  );
}
