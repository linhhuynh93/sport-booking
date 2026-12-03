import { useState } from 'react';
import { Building2, GraduationCap, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDate } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { commonApi } from '@/shared/api/common';
import { useAuth } from '@/shared/auth/AuthProvider';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { Button } from '@/shared/ui/Button';
import { Field, TextInput } from '@/shared/ui/Field';

export function AccountPage() {
  const { user, signOut, refresh, corporate } = useAuth();
  const { features, today } = useMeta();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    old_password: '',
    new_password: '',
  });
  const save = useApiMutation(
    () =>
      commonApi.updateMe({
        name: form.name,
        email: form.email,
        ...(form.new_password ? { old_password: form.old_password, new_password: form.new_password } : {}),
      }),
    {
      success: 'Đã lưu thông tin',
      onSuccess: () => {
        setForm({ ...form, old_password: '', new_password: '' });
        refresh();
      },
    },
  );

  if (!user) return null;

  return (
    <div className="container page" style={{ maxWidth: 560 }}>
      <h1>Tài khoản</h1>
      {features.membership && (
        <Link to="/plus" className="card account-perk">
          <Star size={20} />
          <span>
            <b>SanGo+</b>
            <span className="small muted">
              {user.plus_until && user.plus_until >= today
                ? ` Hội viên đến ${formatDate(user.plus_until)}`
                : ' Miễn phí tiện ích, đặt trước xa hơn'}
            </span>
          </span>
        </Link>
      )}
      {corporate && (
        <div className="card account-perk">
          <Building2 size={20} />
          <span>
            <b>{corporate.name}</b>
            <span className="small muted"> · số dư {formatMoney(corporate.credit)}</span>
            <div className="tiny faint">
              Chọn “Tài khoản doanh nghiệp” khi thanh toán để công ty trả tiền sân.
            </div>
          </span>
        </div>
      )}
      {features.coaches && (
        <Link to="/coaches?tab=mine" className="card account-perk">
          <GraduationCap size={20} />
          <span>
            <b>Huấn luyện viên</b>
            <span className="small muted"> Lịch học của bạn · Đăng ký làm HLV</span>
          </span>
        </Link>
      )}
      <div className="card">
        <div className="row between">
          <div>
            <b>{user.phone}</b>
            <div className="small muted">Điểm uy tín: {user.reputation}/100</div>
          </div>
          <Button
            variant="ghost"
            onClick={() => {
              void signOut().then(() => {
                void navigate('/');
              });
            }}
          >
            Đăng xuất
          </Button>
        </div>
        {user.reputation < 70 && (
          <p className="small" style={{ color: 'var(--danger)' }}>
            Uy tín thấp do bỏ sân không báo. Bạn cần thanh toán trước khi đặt.
          </p>
        )}
      </div>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <Field label="Họ tên">
          <TextInput
            value={form.name}
            onChange={(e) => {
              setForm({ ...form, name: e.target.value });
            }}
          />
        </Field>
        <Field label="Email">
          <TextInput
            type="email"
            value={form.email}
            onChange={(e) => {
              setForm({ ...form, email: e.target.value });
            }}
          />
        </Field>
        <h3>Đổi mật khẩu</h3>
        <Field label="Mật khẩu hiện tại">
          <TextInput
            type="password"
            autoComplete="current-password"
            value={form.old_password}
            onChange={(e) => {
              setForm({ ...form, old_password: e.target.value });
            }}
          />
        </Field>
        <Field label="Mật khẩu mới" hint="Để trống nếu không đổi">
          <TextInput
            type="password"
            autoComplete="new-password"
            value={form.new_password}
            onChange={(e) => {
              setForm({ ...form, new_password: e.target.value });
            }}
          />
        </Field>
        <Button type="submit" loading={save.isPending}>
          Lưu thay đổi
        </Button>
      </form>
    </div>
  );
}
