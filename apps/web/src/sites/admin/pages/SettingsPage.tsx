import type { Settings } from '@sango/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { queryKeys } from '@/shared/api/common';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { Field, TextInput } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { adminApi, adminKeys } from '../api';

const NUMBER_FIELDS: {
  key: Exclude<keyof Settings, 'platform_name' | 'platform_bank'>;
  label: string;
  hint: string;
}[] = [
  {
    key: 'commission_rate',
    label: 'Hoa hồng gói Miễn phí (%)',
    hint: 'Gói Pro 7%, Doanh nghiệp 5% – xem docs/KIEM_TIEN.md',
  },
  {
    key: 'service_fee',
    label: 'Phí tiện ích mỗi đơn online (đồng)',
    hint: 'Người chơi trả thêm, không hoàn khi huỷ. Đặt 0 để tắt',
  },
  { key: 'full_refund_hours', label: 'Hoàn 100% nếu huỷ trước (giờ)', hint: 'Sau mốc này hoàn 50%' },
  { key: 'cancel_min_hours', label: 'Không cho huỷ khi còn dưới (giờ)', hint: '' },
  { key: 'max_days_ahead', label: 'Cho đặt trước tối đa (ngày)', hint: '' },
  {
    key: 'addon_commission_rate',
    label: 'Hoa hồng bán thêm (%)',
    hint: 'Trên tiền nước, thuê vợt… khách mua kèm khi đặt online',
  },
  { key: 'plus_price', label: 'Giá SanGo+ mỗi tháng (đồng)', hint: 'Gói 12 tháng chỉ tính 10 tháng' },
  { key: 'plus_days_ahead', label: 'Hội viên SanGo+ đặt trước tối đa (ngày)', hint: '' },
  { key: 'tournament_commission_rate', label: 'Phí sàn trên lệ phí giải đấu (%)', hint: '' },
  { key: 'coach_commission_rate', label: 'Phí sàn mỗi buổi học HLV (%)', hint: '' },
  { key: 'corporate_fee_rate', label: 'Phí quản lý quỹ doanh nghiệp (%)', hint: 'Tính trên mỗi lần nạp quỹ' },
];

export function SettingsPage() {
  const { data } = useQuery({ queryKey: adminKeys.settings, queryFn: adminApi.settings });
  if (!data) return <Loading />;
  return <SettingsForm initial={data} />;
}

function SettingsForm({ initial }: { initial: Settings }) {
  const confirm = useConfirm();
  const [form, setForm] = useState(initial);
  const save = useApiMutation(() => adminApi.saveSettings(form), {
    success: 'Đã lưu cấu hình',
    invalidate: [adminKeys.settings, queryKeys.meta],
    onSuccess: setForm,
  });

  return (
    <>
      <PageHeader title="Cấu hình nền tảng" />
      <form
        className="card"
        style={{ maxWidth: 560 }}
        onSubmit={(e) => {
          e.preventDefault();
          const changed = NUMBER_FIELDS.filter((f) => form[f.key] !== initial[f.key]);
          void confirm({
            title: 'Lưu cấu hình nền tảng?',
            message: (
              <>
                Áp dụng ngay cho mọi cụm sân và đơn đặt mới.
                {changed.length > 0 && (
                  <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                    {changed.map((f) => (
                      <li key={f.key}>
                        {f.label}: {initial[f.key]} → <b>{form[f.key]}</b>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ),
            confirmText: 'Lưu cấu hình',
          }).then((ok) => {
            if (ok) save.mutate();
          });
        }}
      >
        <Field label="Tên nền tảng">
          <TextInput
            value={form.platform_name}
            onChange={(e) => {
              setForm({ ...form, platform_name: e.target.value });
            }}
          />
        </Field>
        <Field label="Tài khoản nhận tiền của sàn" hint="Hiện cho chủ sân khi mua gói dịch vụ / đẩy top">
          <TextInput
            value={form.platform_bank}
            onChange={(e) => {
              setForm({ ...form, platform_bank: e.target.value });
            }}
          />
        </Field>
        {NUMBER_FIELDS.map((f) => (
          <Field key={f.key} label={f.label} hint={f.hint || undefined}>
            <TextInput
              type="number"
              min={0}
              value={form[f.key]}
              onChange={(e) => {
                setForm({ ...form, [f.key]: Number(e.target.value) });
              }}
            />
          </Field>
        ))}
        <Button type="submit" loading={save.isPending}>
          Lưu cấu hình
        </Button>
      </form>
    </>
  );
}
