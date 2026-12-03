import type { Ad, AdInput } from '@sango/shared';
import { useState } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { addDays } from '@/shared/lib/date';
import { Button } from '@/shared/ui/Button';
import { Field, Select, TextArea, TextInput } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { adminApi, adminKeys } from '../api';

export const PLACEMENT_LABEL: Record<AdInput['placement'], string> = {
  home: 'Trang chủ (dưới danh sách sân)',
  booking_success: 'Màn hình đặt sân thành công',
};

/** Tạo / sửa banner nhãn hàng */
export function AdFormModal({ ad, onClose }: { ad?: Ad; onClose: () => void }) {
  const { today, sports } = useMeta();
  const [form, setForm] = useState<AdInput>(
    ad ?? {
      advertiser: '',
      title: '',
      body: '',
      cta: 'Xem ngay',
      url: 'https://',
      placement: 'home',
      sport: null,
      starts_on: today,
      ends_on: addDays(today, 29),
      price: 3_000_000,
      active: true,
    },
  );
  const set = (patch: Partial<AdInput>): void => {
    setForm({ ...form, ...patch });
  };
  const save = useApiMutation(
    async () => {
      if (ad) await adminApi.updateAd(ad.id, form);
      else await adminApi.createAd(form);
    },
    {
      success: ad ? 'Đã lưu banner' : 'Đã tạo banner',
      invalidate: [adminKeys.ads, adminKeys.revenueAll],
      onSuccess: onClose,
    },
  );

  return (
    <Modal
      title={ad ? 'Sửa banner' : 'Banner mới'}
      onClose={onClose}
      footer={
        <Button
          loading={save.isPending}
          onClick={() => {
            save.mutate();
          }}
        >
          {ad ? 'Lưu' : 'Tạo banner'}
        </Button>
      }
    >
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Nhãn hàng">
          <TextInput
            value={form.advertiser}
            onChange={(e) => {
              set({ advertiser: e.target.value });
            }}
          />
        </Field>
        <Field label="Nút bấm">
          <TextInput
            value={form.cta}
            maxLength={24}
            onChange={(e) => {
              set({ cta: e.target.value });
            }}
          />
        </Field>
      </div>
      <Field label="Tiêu đề">
        <TextInput
          value={form.title}
          maxLength={80}
          onChange={(e) => {
            set({ title: e.target.value });
          }}
        />
      </Field>
      <Field label="Mô tả ngắn">
        <TextArea
          rows={2}
          maxLength={160}
          value={form.body}
          onChange={(e) => {
            set({ body: e.target.value });
          }}
        />
      </Field>
      <Field label="Đường dẫn của nhãn hàng">
        <TextInput
          value={form.url}
          inputMode="url"
          onChange={(e) => {
            set({ url: e.target.value });
          }}
        />
      </Field>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Vị trí">
          <Select
            value={form.placement}
            onChange={(e) => {
              set({ placement: e.target.value as AdInput['placement'] });
            }}
          >
            {Object.entries(PLACEMENT_LABEL).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Nhắm theo môn" hint="Hiện ưu tiên khi người chơi lọc đúng môn">
          <Select
            value={form.sport ?? ''}
            onChange={(e) => {
              set({ sport: e.target.value || null });
            }}
          >
            <option value="">Mọi môn</option>
            {Object.entries(sports).map(([k, s]) => (
              <option key={k} value={k}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Bắt đầu">
          <TextInput
            type="date"
            value={form.starts_on}
            onChange={(e) => {
              set({ starts_on: e.target.value });
            }}
          />
        </Field>
        <Field label="Kết thúc">
          <TextInput
            type="date"
            value={form.ends_on}
            onChange={(e) => {
              set({ ends_on: e.target.value });
            }}
          />
        </Field>
        <Field label="Giá hợp đồng (đ)" hint="Ghi nhận doanh thu chia đều theo ngày chạy">
          <TextInput
            type="number"
            min={0}
            step={100000}
            value={form.price}
            onChange={(e) => {
              set({ price: Number(e.target.value) });
            }}
          />
        </Field>
        <Field label="Trạng thái">
          <Select
            value={form.active ? '1' : '0'}
            onChange={(e) => {
              set({ active: e.target.value === '1' });
            }}
          >
            <option value="1">Đang bật</option>
            <option value="0">Tạm tắt</option>
          </Select>
        </Field>
      </div>
    </Modal>
  );
}
