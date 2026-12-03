import type { BookingView, CreateMatchInput } from '@sango/shared';
import { useState } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { formatDate } from '@/shared/lib/date';
import { formatHourRange } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Field, Select, TextArea, TextInput } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { playerApi, playerKeys } from '../api';

const LEVELS = ['Mới chơi', 'Trung bình', 'Khá', 'Giỏi'];

/** Đăng kèo tìm người chơi cùng / đội đối từ 1 đơn đã đặt */
export function CreateMatchModal({ booking, onClose }: { booking: BookingView; onClose: () => void }) {
  const [form, setForm] = useState<CreateMatchInput>({
    booking_id: booking.id,
    type: 'players',
    level: 'Trung bình',
    slots_needed: 2,
    price_per_person: 0,
    note: '',
  });
  const create = useApiMutation(() => playerApi.createMatch(form), {
    success: 'Đã đăng kèo!',
    invalidate: [playerKeys.myBookings, playerKeys.matchesAll, playerKeys.myMatches],
    onSuccess: onClose,
  });

  return (
    <Modal
      title="Đăng kèo ghép"
      onClose={onClose}
      footer={
        <Button
          block
          loading={create.isPending}
          onClick={() => {
            create.mutate();
          }}
        >
          Đăng kèo
        </Button>
      }
    >
      <p className="small muted">
        {booking.venue_name} – {booking.court_name} · {formatDate(booking.date)} ·{' '}
        {formatHourRange(booking.start_hour, booking.end_hour)}
      </p>
      <Field label="Loại kèo">
        <Select
          value={form.type}
          onChange={(e) => {
            setForm({ ...form, type: e.target.value as CreateMatchInput['type'] });
          }}
        >
          <option value="players">Tìm thêm người chơi cùng</option>
          <option value="opponent">Tìm đội đối (cáp kèo)</option>
        </Select>
      </Field>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Trình độ">
          <Select
            value={form.level}
            onChange={(e) => {
              setForm({ ...form, level: e.target.value });
            }}
          >
            {LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </Select>
        </Field>
        {form.type === 'players' && (
          <Field label="Cần thêm (người)">
            <TextInput
              type="number"
              min={1}
              max={20}
              value={form.slots_needed}
              onChange={(e) => {
                setForm({ ...form, slots_needed: Number(e.target.value) });
              }}
            />
          </Field>
        )}
      </div>
      <Field label="Chia tiền mỗi người (đ)" hint="Để 0 nếu miễn phí hoặc thoả thuận sau">
        <TextInput
          type="number"
          min={0}
          step={5000}
          value={form.price_per_person}
          onChange={(e) => {
            setForm({ ...form, price_per_person: Number(e.target.value) });
          }}
        />
      </Field>
      <Field label="Ghi chú">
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
