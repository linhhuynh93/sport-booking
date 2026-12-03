import type { Role } from '@sango/shared';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { AuthForm } from '../auth/AuthForm';
import { Button } from '../ui/Button';
import { CourtLines, Wordmark } from '../ui/Logo';
import { FullPageSpinner } from '../ui/Spinner';

interface StaffGateProps {
  role: Extract<Role, 'owner' | 'admin'>;
  title: string;
  subtitle: string;
  /** Lợi ích hiển thị ở cột trái màn hình đăng nhập */
  pitch: { headline: string; points: string[] };
  demoAccounts: { label: string; phone: string; password: string }[];
  children: ReactNode;
}

/** Chỉ cho vào site khi đã đăng nhập đúng vai trò (admin vào được mọi site) */
export function StaffGate({ role, title, subtitle, pitch, demoAccounts, children }: StaffGateProps) {
  const { user, orgs, isLoading, isRefreshing, signOut } = useAuth();
  if (isLoading) return <FullPageSpinner />;

  // trang chủ sân: tài khoản chủ sân hoặc bất kỳ ai là thành viên 1 tổ chức (quản lý, nhân viên)
  const allowed =
    !!user && (user.role === role || user.role === 'admin' || (role === 'owner' && orgs.length > 0));
  if (allowed) return <>{children}</>;
  if (user && isRefreshing) return <FullPageSpinner />;

  return (
    <div className="auth-page">
      <section className="auth-art">
        <CourtLines />
        <Wordmark size={30} />
        <div>
          <h2>{pitch.headline}</h2>
          <ul>
            {pitch.points.map((p) => (
              <li key={p}>
                <Check size={18} /> {p}
              </li>
            ))}
          </ul>
        </div>
        <span className="small" style={{ opacity: 0.7 }}>
          © SanGo · Nền tảng đặt sân thể thao
        </span>
      </section>
      <section className="auth-main">
        <div className="auth-box">
          <Wordmark size={28} />
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {user ? (
            <>
              <p>
                Tài khoản <b>{user.name}</b> không có quyền truy cập trang này.
              </p>
              <Button variant="secondary" block onClick={() => void signOut()}>
                Đăng nhập tài khoản khác
              </Button>
            </>
          ) : (
            <AuthForm role="owner" allowRegister={role === 'owner'} demoAccounts={demoAccounts} />
          )}
        </div>
      </section>
    </div>
  );
}
