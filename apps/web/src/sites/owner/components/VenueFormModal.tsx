import type { OwnerVenue, VenueInput } from '@sango/shared';
import { useState } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useMeta } from '@/shared/hooks/useMeta';
import { cn } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Field, HourSelect, Select, TextArea, TextInput } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { ownerApi, ownerKeys } from '../api';

const EMPTY: VenueInput = {
  name: '',
  address: '',
  district: '',
  lat: null,
  lng: null,
  description: '',
  amenities: [],
  open_hour: 5,
  close_hour: 23,
  peak_start: 17,
  peak_end: 21,
  phone: '',
  bank_info: '',
  auto_confirm: true,
};

const toInput = (v: OwnerVenue): VenueInput => ({
  name: v.name,
  address: v.address,
  district: v.district,
  lat: v.lat,
  lng: v.lng,
  description: v.description,
  amenities: v.amenities,
  open_hour: v.open_hour,
  close_hour: v.close_hour,
  peak_start: v.peak_start,
  peak_end: v.peak_end,
  phone: v.phone,
  bank_info: v.bank_info,
  auto_confirm: Boolean(v.auto_confirm),
});

export function VenueFormModal({ venue, onClose }: { venue?: OwnerVenue; onClose: () => void }) {
  const { districts, amenities } = useMeta();
  const [form, setForm] = useState<VenueInput>(venue ? toInput(venue) : EMPTY);
  const set = <K extends keyof VenueInput>(key: K, value: VenueInput[K]): void => {
    setForm((f) => ({ ...f, [key]: value }));
  };
  const save = useApiMutation<unknown>(
    () => (venue ? ownerApi.updateVenue(venue.id, form) : ownerApi.createVenue(form)),
    {
      success: venue ? 'Đã lưu cụm sân' : 'Đã tạo cụm sân, chờ quản trị viên duyệt',
      invalidate: [ownerKeys.venues],
      onSuccess: onClose,
    },
  );

  return (
    <Modal
      wide
      title={venue ? `Sửa ${venue.name}` : 'Thêm cụm sân mới'}
      onClose={onClose}
      footer={
        <Button
          loading={save.isPending}
          onClick={() => {
            save.mutate();
          }}
        >
          {venue ? 'Lưu' : 'Tạo cụm sân'}
        </Button>
      }
    >
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Tên cụm sân">
          <TextInput
            value={form.name}
            onChange={(e) => {
              set('name', e.target.value);
            }}
          />
        </Field>
        <Field label="Số điện thoại liên hệ">
          <TextInput
            inputMode="tel"
            value={form.phone}
            onChange={(e) => {
              set('phone', e.target.value);
            }}
          />
        </Field>
        <Field label="Địa chỉ">
          <TextInput
            value={form.address}
            onChange={(e) => {
              set('address', e.target.value);
            }}
          />
        </Field>
        <Field label="Quận / huyện">
          <Select
            value={form.district}
            onChange={(e) => {
              set('district', e.target.value);
            }}
          >
            <option value="">— Chọn —</option>
            {districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid grid-4" style={{ gap: 10 }}>
        <Field label="Mở cửa">
          <HourSelect
            value={form.open_hour}
            onChange={(h) => {
              set('open_hour', h);
            }}
          />
        </Field>
        <Field label="Đóng cửa">
          <HourSelect
            value={form.close_hour}
            onChange={(h) => {
              set('close_hour', h);
            }}
          />
        </Field>
        <Field label="Cao điểm từ">
          <HourSelect
            value={form.peak_start}
            onChange={(h) => {
              set('peak_start', h);
            }}
          />
        </Field>
        <Field label="Cao điểm đến">
          <HourSelect
            value={form.peak_end}
            onChange={(h) => {
              set('peak_end', h);
            }}
          />
        </Field>
      </div>
      <Field label="Giới thiệu">
        <TextArea
          rows={3}
          value={form.description}
          onChange={(e) => {
            set('description', e.target.value);
          }}
        />
      </Field>
      <Field label="Tiện ích">
        <div className="row" style={{ gap: 6 }}>
          {amenities.map((a) => {
            const on = form.amenities.includes(a);
            return (
              <button
                key={a}
                type="button"
                className={cn('chip', on && 'on')}
                onClick={() => {
                  set('amenities', on ? form.amenities.filter((x) => x !== a) : [...form.amenities, a]);
                }}
              >
                {a}
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="Thông tin chuyển khoản" hint="Hiển thị cho khách chọn thanh toán chuyển khoản">
        <TextInput
          value={form.bank_info}
          placeholder="VD: Vietcombank 0123456789 – NGUYEN VAN A"
          onChange={(e) => {
            set('bank_info', e.target.value);
          }}
        />
      </Field>
      <label className="row nowrap" style={{ fontWeight: 400 }}>
        <input
          type="checkbox"
          checked={form.auto_confirm}
          onChange={(e) => {
            set('auto_confirm', e.target.checked);
          }}
        />
        Tự động xác nhận đơn đặt online (không cần duyệt tay)
      </label>
    </Modal>
  );
}
