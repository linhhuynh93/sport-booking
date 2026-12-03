import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

export interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  confirmText?: string;
  /** Thao tác khó hoàn tác (huỷ, khoá, ẩn…): nút xác nhận màu đỏ */
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

interface Pending {
  options: ConfirmOptions;
  resolve: (ok: boolean) => void;
}

/**
 * Hộp thoại xác nhận dùng chung. Trong component:
 *   const confirm = useConfirm();
 *   if (await confirm({ title: 'Khoá tài khoản?' })) mutate();
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = useCallback<ConfirmFn>(
    (options) =>
      new Promise<boolean>((resolve) => {
        setPending({ options, resolve });
      }),
    [],
  );

  const close = useCallback(
    (ok: boolean): void => {
      pending?.resolve(ok);
      setPending(null);
    },
    [pending],
  );
  const cancel = useCallback(() => {
    close(false);
  }, [close]);

  const o = pending?.options;
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {o && (
        <Modal
          title={o.title}
          onClose={cancel}
          footer={
            <>
              <Button variant="secondary" onClick={cancel}>
                Quay lại
              </Button>
              <Button
                variant={o.danger ? 'danger' : 'primary'}
                autoFocus
                onClick={() => {
                  close(true);
                }}
              >
                {o.confirmText ?? 'Xác nhận'}
              </Button>
            </>
          }
        >
          {o.message && <div className="muted">{o.message}</div>}
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm phải dùng bên trong <ConfirmProvider>');
  return confirm;
}
