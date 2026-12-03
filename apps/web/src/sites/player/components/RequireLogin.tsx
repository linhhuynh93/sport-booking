import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from '@/shared/auth/AuthProvider';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { useLoginPrompt } from './LoginPrompt';

/** Bọc các trang cần đăng nhập */
export function RequireLogin({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const { openLogin } = useLoginPrompt();
  if (isLoading) return <Loading />;
  if (user) return children;
  return (
    <div className="container page">
      <EmptyState icon={Lock} text="Vui lòng đăng nhập để tiếp tục">
        <Button onClick={openLogin}>Đăng nhập</Button>
      </EmptyState>
    </div>
  );
}
