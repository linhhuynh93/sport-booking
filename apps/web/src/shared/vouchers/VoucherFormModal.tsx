import type { VoucherInput } from '@sango/shared';
import { useState } from 'react';
import { useApiMutation } from '../hooks/useApiMutation';
import { Button } from '../ui/Button';
import { Field, Select, TextInput } from '../ui/Field';
import { Modal } from '../ui/Modal';

interface VoucherFormModalProps {
  /** Danh sách cụm sân để chọn (chủ sân). Bỏ trống = voucher toàn sàn (admin) */
  venues?: { id: number; name: string }[];
  onSubmit: (input: VoucherInput) => Promise<unknown>;
  invalidate: readonly (readonly unknown[])[];
  onClose: () => void;
}

export function VoucherFormModal({ venues, onSubmit, invalidate, onClose }: VoucherFormModalProps) {
  const [form, setForm] = useState<VoucherInput>({
    venue_id: venues?.[0]?.id,
    code: '',
    description: '',
    type: 'percent',
    value: 10,
    max_discount: 50000,
    min_order: 0,
    uses_left: 100,
    valid_to: null,
  });
  const save = useApiMutation(() => onSubmit(form), {
    success: 'Đã tạo mã giảm giá',
    invalidate: [...invalidate],
    onSuccess: onClose,
  });
  const num = (key: 'value' | 'max_discount' | 'min_order' | 'uses_left', label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <TextInput
        type="number"
        min={0}
        value={form[key]}
        onChange={(e) => {
          setForm({ ...form, [key]: Number(e.target.value) });
        }}
      />
    </Field>
  );

  return (
    <Modal
      title="Tạo mã giảm giá"
      onClose={onClose}
      footer={
        <Button
          loading={save.isPending}
          onClick={() => {
            save.mutate();
          }}
        >
          Tạo mã
        </Button>
      }
    >
      {venues && (
        <Field label="Áp dụng cho cụm sân">
          <Select
            value={form.venue_id}
            onChange={(e) => {
              setForm({ ...form, venue_id: Number(e.target.value) });
            }}
          >
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Mã">
          <TextInput
            value={form.code}
            placeholder="VD: HE2026"
            onChange={(e) => {
              setForm({ ...form, code: e.target.value.toUpperCase() });
            }}
          />
        </Field>
        <Field label="Loại giảm">
          <Select
            value={form.type}
            onChange={(e) => {
              setForm({ ...form, type: e.target.value as VoucherInput['type'] });
            }}
          >
            <option value="percent">Theo %</option>
            <option value="fixed">Số tiền cố định</option>
          </Select>
        </Field>
      </div>
      <Field label="Mô tả">
        <TextInput
          value={form.description}
          placeholder="VD: Giảm 10% tối đa 50k cho khách mới"
          onChange={(e) => {
            setForm({ ...form, description: e.target.value });
          }}
        />
      </Field>
      <div className="grid grid-2" style={{ gap: 10 }}>
        {num('value', form.type === 'percent' ? 'Giảm (%)' : 'Giảm (đ)')}
        {form.type === 'percent' && num('max_discount', 'Giảm tối đa (đ)', '0 = không giới hạn')}
        {num('min_order', 'Đơn tối thiểu (đ)')}
        {num('uses_left', 'Số lượt dùng')}
      </div>
      <Field label="Hết hạn" hint="Để trống nếu không giới hạn">
        <TextInput
          type="date"
          value={form.valid_to ?? ''}
          onChange={(e) => {
            setForm({ ...form, valid_to: e.target.value || null });
          }}
        />
      </Field>
    </Modal>
  );
}
