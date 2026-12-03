import type { PublicUser } from '@sango/shared';
import { useState, type SyntheticEvent } from 'react';
import { commonApi } from '../api/common';
import { Button } from '../ui/Button';
import { Field, TextInput } from '../ui/Field';
import { useToast } from '../ui/Toast';
import { useAuth } from './AuthProvider';

interface AuthFormProps {
  /** Vai trò khi đăng ký tài khoản mới */
  role: 'player' | 'owner';
  allowRegister?: boolean;
  onDone?: (user: PublicUser) => void;
  /** Gợi ý tài khoản demo (chỉ hiển thị khi chạy dev) */
  demoAccounts?: { label: string; phone: string; password: string }[];
}

export function AuthForm({ role, allowRegister = true, onDone, demoAccounts = [] }: AuthFormProps) {
  const { signIn } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';

  const update = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  const submit = async (e: SyntheticEvent): Promise<void> => {
    e.preventDefault();
    setBusy(true);
    try {
      const auth = isRegister
        ? await commonApi.register({ ...form, role })
        : await commonApi.login({ phone: form.phone, password: form.password });
      signIn(auth);
      onDone?.(auth.user);
    } catch (error) {
      toast.error(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)}>
      {isRegister && (
        <Field label="Họ tên">
          <TextInput value={form.name} onChange={update('name')} autoComplete="name" required />
        </Field>
      )}
      <Field label="Số điện thoại">
        <TextInput
          value={form.phone}
          onChange={update('phone')}
          inputMode="tel"
          autoComplete="tel"
          placeholder="09xxxxxxxx"
          required
        />
      </Field>
      <Field label="Mật khẩu">
        <TextInput
          type="password"
          value={form.password}
          onChange={update('password')}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          required
        />
      </Field>
      <Button type="submit" size="lg" block loading={busy}>
        {isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}
      </Button>

      {allowRegister && (
        <p className="center small" style={{ marginTop: 14 }}>
          {isRegister ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setMode(isRegister ? 'login' : 'register');
            }}
          >
            {isRegister ? 'Đăng nhập' : 'Đăng ký ngay'}
          </a>
        </p>
      )}

      {import.meta.env.DEV && demoAccounts.length > 0 && (
        <div className="demo-box">
          Tài khoản demo (bấm để điền):{' '}
          {demoAccounts.map((a) => (
            <code
              key={a.phone}
              style={{ marginRight: 6 }}
              onClick={() => {
                setForm((f) => ({ ...f, phone: a.phone, password: a.password }));
              }}
            >
              {a.label}
            </code>
          ))}
        </div>
      )}
    </form>
  );
}
