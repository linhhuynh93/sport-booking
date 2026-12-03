import type { Court, CourtInput } from '@sango/shared';
import { useState } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { Button } from '@/shared/ui/Button';
import { Field, Select, TextInput } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { ownerApi, ownerKeys } from '../api';

interface CourtFormModalProps {
  venueId: number;
  court?: Court;
  onClose: () => void;
}

export function CourtFormModal({ venueId, court, onClose }: CourtFormModalProps) {
  const { sports } = useMeta();
  const firstSport = Object.keys(sports)[0] ?? 'football5';
  const [form, setForm] = useState<CourtInput>(
    court
      ? {
          name: court.name,
          sport: court.sport,
          surface: court.surface,
          price: court.price,
          peak_price: court.peak_price,
          weekend_price: court.weekend_price,
          active: Boolean(court.active),
        }
      : {
          name: '',
          sport: firstSport,
          surface: '',
          price: sports[firstSport]?.defaultPrice ?? 100000,
          peak_price: 0,
          weekend_price: 0,
          active: true,
        },
  );
  const save = useApiMutation<unknown>(
    () => (court ? ownerApi.updateCourt(court.id, form) : ownerApi.createCourt(venueId, form)),
    { success: 'Đã lưu sân', invalidate: [ownerKeys.venues], onSuccess: onClose },
  );
  const money = (key: 'price' | 'peak_price' | 'weekend_price', label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <TextInput
        type="number"
        min={0}
        step={10000}
        value={form[key]}
        onChange={(e) => {
          setForm({ ...form, [key]: Number(e.target.value) });
        }}
      />
    </Field>
  );

  return (
    <Modal
      title={court ? `Sửa ${court.name}` : 'Thêm sân'}
      onClose={onClose}
      footer={
        <Button
          loading={save.isPending}
          onClick={() => {
            save.mutate();
          }}
        >
          Lưu
        </Button>
      }
    >
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Tên sân">
          <TextInput
            value={form.name}
            placeholder="VD: Sân 1"
            onChange={(e) => {
              setForm({ ...form, name: e.target.value });
            }}
          />
        </Field>
        <Field label="Môn">
          <Select
            value={form.sport}
            onChange={(e) => {
              setForm({ ...form, sport: e.target.value });
            }}
          >
            {Object.entries(sports).map(([key, s]) => (
              <option key={key} value={key}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Mặt sân">
        <TextInput
          value={form.surface}
          placeholder="Cỏ nhân tạo, thảm PU…"
          onChange={(e) => {
            setForm({ ...form, surface: e.target.value });
          }}
        />
      </Field>
      <div className="grid grid-3" style={{ gap: 10 }}>
        {money('price', 'Giá thường / giờ')}
        {money('peak_price', 'Giá cao điểm', '0 = như giá thường')}
        {money('weekend_price', 'Giá cuối tuần', '0 = như giá thường')}
      </div>
      <label className="row nowrap" style={{ fontWeight: 400 }}>
        <input
          type="checkbox"
          checked={form.active}
          onChange={(e) => {
            setForm({ ...form, active: e.target.checked });
          }}
        />
        Đang mở cho đặt
      </label>
    </Modal>
  );
}
