import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/shared/auth/AuthProvider';
import { AuthForm } from '@/shared/auth/AuthForm';
import { Modal } from '@/shared/ui/Modal';

interface LoginPromptValue {
  /** true nếu đã đăng nhập; nếu chưa thì mở hộp đăng nhập và trả false */
  requireLogin: () => boolean;
  openLogin: () => void;
}

const LoginPromptContext = createContext<LoginPromptValue | null>(null);

export const DEMO_PLAYERS = [
  { label: 'Người chơi', phone: '0944444444', password: 'player123' },
  { label: 'Người chơi 2', phone: '0955555555', password: 'player123' },
];

export function LoginPromptProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const openLogin = useCallback(() => {
    setOpen(true);
  }, []);
  const value = useMemo<LoginPromptValue>(
    () => ({
      openLogin,
      requireLogin: () => {
        if (user) return true;
        setOpen(true);
        return false;
      },
    }),
    [user, openLogin],
  );

  return (
    <LoginPromptContext.Provider value={value}>
      {children}
      {open && (
        <Modal
          title="Đăng nhập"
          onClose={() => {
            setOpen(false);
          }}
        >
          <AuthForm
            role="player"
            demoAccounts={DEMO_PLAYERS}
            onDone={() => {
              setOpen(false);
            }}
          />
        </Modal>
      )}
    </LoginPromptContext.Provider>
  );
}

export function useLoginPrompt(): LoginPromptValue {
  const ctx = useContext(LoginPromptContext);
  if (!ctx) throw new Error('useLoginPrompt phải dùng bên trong <LoginPromptProvider>');
  return ctx;
}
