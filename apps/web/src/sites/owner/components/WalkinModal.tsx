import type { Court, WalkinInput } from '@sango/shared';
import { useState } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { formatDate } from '@/shared/lib/date';
import { Button } from '@/shared/ui/Button';
import { Field, HourSelect, Select, TextArea, TextInput } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { Tabs } from '@/shared/ui/Tabs';
import { ownerApi, ownerKeys } from '../api';

interface WalkinModalProps {
  courts: Court[];
  date: string;
  initial: { courtId: number; hour: number };
  closeHour: number;
  onClose: () => void;
}

/** Thêm khách vãng lai (đặt qua điện thoại / tại quầy) hoặc khoá sân để bảo trì */
export function WalkinModal({ courts, date, initial, closeHour, onClose }: WalkinModalProps) {
  const [form, setForm] = useState<WalkinInput>({
    court_id: initial.courtId,
    date,
    start_hour: initial.hour,
    end_hour: Math.min(initial.hour + 1, closeHour),
    source: 'walkin',
    customer_name: '',
    customer_phone: '',
    total: null,
    paid: false,
    repeat_weeks: 1,
    note: '',
  });
  const save = useApiMutation(() => ownerApi.createWalkin(form), {
    success: (r) => (r.count > 1 ? `Đã thêm ${String(r.count)} buổi` : 'Đã thêm vào lịch'),
    invalidate: [...ownerKeys.bookingRelated],
    onSuccess: onClose,
  });
  const isBlock = form.source === 'block';

  return (
    <Modal
      title={`Thêm lịch · ${formatDate(date)}`}
      onClose={onClose}
      footer={
        <Button
          block
          loading={save.isPending}
          onClick={() => {
            save.mutate();
          }}
        >
          {isBlock ? 'Khoá sân' : 'Thêm khách'}
        </Button>
      }
    >
      <Tabs
        items={[
          { value: 'walkin', label: 'Khách vãng lai' },
          { value: 'block', label: 'Khoá sân (bảo trì, việc riêng)' },
        ]}
        value={form.source}
        onChange={(source) => {
          setForm({ ...form, source });
        }}
      />
      <Field label="Sân">
        <Select
          value={form.court_id}
          onChange={(e) => {
            setForm({ ...form, court_id: Number(e.target.value) });
          }}
        >
          {courts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Từ">
          <HourSelect
            value={form.start_hour}
            to={closeHour - 1}
            onChange={(h) => {
              setForm({ ...form, start_hour: h, end_hour: Math.max(form.end_hour, h + 1) });
            }}
          />
        </Field>
        <Field label="Đến">
          <HourSelect
            value={form.end_hour}
            from={form.start_hour + 1}
            to={closeHour}
            onChange={(h) => {
              setForm({ ...form, end_hour: h });
            }}
          />
        </Field>
      </div>
      {!isBlock && (
        <>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <Field label="Tên khách">
              <TextInput
                value={form.customer_name}
                onChange={(e) => {
                  setForm({ ...form, customer_name: e.target.value });
                }}
              />
            </Field>
            <Field label="Số điện thoại">
              <TextInput
                inputMode="tel"
                value={form.customer_phone}
                onChange={(e) => {
                  setForm({ ...form, customer_phone: e.target.value });
                }}
              />
            </Field>
          </div>
          <Field label="Thành tiền (đ)" hint="Để trống để tính theo bảng giá">
            <TextInput
              type="number"
              min={0}
              step={10000}
              value={form.total ?? ''}
              onChange={(e) => {
                setForm({ ...form, total: e.target.value === '' ? null : Number(e.target.value) });
              }}
            />
          </Field>
          <label className="row nowrap" style={{ fontWeight: 400 }}>
            <input
              type="checkbox"
              checked={form.paid}
              onChange={(e) => {
                setForm({ ...form, paid: e.target.checked });
              }}
            />
            Đã thu tiền
          </label>
        </>
      )}
      <Field label="Lặp lại hàng tuần">
        <Select
          value={form.repeat_weeks}
          onChange={(e) => {
            setForm({ ...form, repeat_weeks: Number(e.target.value) });
          }}
        >
          {[1, 2, 4, 8, 12].map((w) => (
            <option key={w} value={w}>
              {w === 1 ? 'Không lặp' : `${String(w)} tuần (khách cố định)`}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={isBlock ? 'Lý do khoá' : 'Ghi chú'}>
        <TextArea
          rows={2}
          value={form.note}
          onChange={(e) => {
            setForm({ ...form, note: e.target.value });
          }}
        />
      </Field>
    </Modal>
  );
}
