import { LogOut, Menu, type LucideIcon } from 'lucide-react';
import { Suspense, useState, type ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { Wordmark } from '../ui/Logo';
import { Loading } from '../ui/Spinner';

export interface NavItem {
  to: string;
  icon: LucideIcon;
  label: string;
  count?: number;
}

interface DashboardLayoutProps {
  badge: string;
  nav: NavItem[];
  footer?: ReactNode;
  /** Nội dung ngay dưới logo (VD chọn tổ chức) */
  top?: ReactNode;
}

const initials = (name = ''): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

/** Khung trang quản trị: sidebar trái + nội dung (dùng cho site chủ sân & admin) */
export function DashboardLayout({ badge, nav, footer, top }: DashboardLayoutProps) {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const close = (): void => {
    setOpen(false);
  };

  return (
    <div className="shell">
      <aside className={open ? 'side open' : 'side'}>
        <div className="logo">
          <Wordmark size={26} />
          <small>{badge}</small>
        </div>
        {top}
        <nav>
          {nav.map(({ to, icon: Icon, label, count }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => (isActive ? 'on' : '')}
              onClick={close}
            >
              <Icon size={18} strokeWidth={1.9} />
              {label}
              {count ? <span className="count">{count}</span> : null}
            </NavLink>
          ))}
        </nav>
        {footer && <div style={{ padding: '12px 4px 0' }}>{footer}</div>}
        <div className="me">
          <span className="avatar">{initials(user?.name)}</span>
          <div className="who">
            <b>{user?.name}</b>
            <span className="tiny faint">{user?.phone}</span>
          </div>
          <button
            type="button"
            className="btn ghost sm icon-only"
            title="Đăng xuất"
            aria-label="Đăng xuất"
            onClick={() => void signOut()}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      <div className="side-backdrop" onClick={close} />
      <main className="main">
        <div className="mobile-bar">
          <button
            type="button"
            className="btn secondary sm icon-only"
            aria-label="Mở menu"
            onClick={() => {
              setOpen(true);
            }}
          >
            <Menu size={18} />
          </button>
          <Wordmark size={22} />
        </div>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

export function PageHeader({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="topbar">
      <div>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {children && <div className="row">{children}</div>}
    </div>
  );
}
