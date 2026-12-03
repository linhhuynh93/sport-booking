import type { BookingInput, CreateBookingResponse, PaymentMethod, VenueAddon } from '@sango/shared';
import { CircleCheck, Hourglass, Minus, Plus, Star } from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/shared/auth/AuthProvider';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { useFeature } from '@/shared/hooks/useMeta';
import { formatDate, dowLong } from '@/shared/lib/date';
import { cn, formatHourRange, formatMoney, PAYMENT_METHOD_LABEL } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Field, Select, TextArea, TextInput } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { playerApi, playerKeys } from '../api';
import { AdBanner } from './AdBanner';
import type { SlotSelection } from './slot-selection';

interface BookingModalProps {
  venueName: string;
  courtName: string;
  date: string;
  selection: SlotSelection;
  /** Dịch vụ bán thêm của cụm sân */
  addons?: VenueAddon[];
  onClose: () => void;
  onBooked: () => void;
}

const PAYMENT_HINT: Record<Exclude<PaymentMethod, 'corporate'>, string> = {
  cash: 'Thanh toán trực tiếp khi đến sân',
  transfer: 'Chuyển khoản theo thông tin chủ sân sau khi đặt',
  online: 'Thanh toán ngay (mô phỏng cổng VNPay/MoMo)',
};

export function BookingModal({
  venueName,
  courtName,
  date,
  selection,
  addons = [],
  onClose,
  onBooked,
}: BookingModalProps) {
  const { user, corporate } = useAuth();
  const membership = useFeature('membership');
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [form, setForm] = useState({
    customer_name: user?.name ?? '',
    customer_phone: user?.phone ?? '',
    note: '',
    voucher: '',
    appliedVoucher: '',
    repeat_weeks: 1,
    payment_method: 'cash' as PaymentMethod,
  });
  const [result, setResult] = useState<CreateBookingResponse | null>(null);

  const input: BookingInput = {
    court_id: selection.courtId,
    date,
    start_hour: selection.start,
    end_hour: selection.end,
    repeat_weeks: form.repeat_weeks,
    voucher_code: form.appliedVoucher,
    addons: Object.entries(picks)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ addon_id: Number(id), qty })),
  };
  const methods: { key: PaymentMethod; label: string; hint: string }[] = [
    ...(['cash', 'transfer', 'online'] as const).map((m) => ({
      key: m,
      label: PAYMENT_METHOD_LABEL[m],
      hint: PAYMENT_HINT[m],
    })),
    ...(corporate
      ? [
          {
            key: 'corporate' as const,
            label: `${PAYMENT_METHOD_LABEL.corporate} · ${corporate.name}`,
            hint: `Công ty trả, trừ vào số dư (còn ${formatMoney(corporate.credit)})`,
          },
        ]
      : []),
  ];
  const quote = useQuery({
    queryKey: ['quote', input],
    queryFn: () => playerApi.quote(input),
    placeholderData: keepPreviousData,
  });

  const book = useApiMutation(
    () =>
      playerApi.book({
        ...input,
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        payment_method: form.payment_method,
        note: form.note,
      }),
    {
      invalidate: [playerKeys.venueAll, playerKeys.myBookings],
      onSuccess: (r) => {
        setResult(r);
        onBooked();
      },
    },
  );

  if (result) return <BookingSuccess result={result} onClose={onClose} />;

  const q = quote.data;
  const unavailable = q?.sessions.filter((s) => !s.available) ?? [];

  return (
    <Modal
      title="Xác nhận đặt sân"
      onClose={onClose}
      footer={
        <Button
          size="lg"
          block
          loading={book.isPending}
          disabled={!q || unavailable.length > 0}
          onClick={() => {
            book.mutate();
          }}
        >
          {form.payment_method === 'online' || form.payment_method === 'corporate'
            ? 'Thanh toán & đặt sân'
            : 'Đặt sân'}{' '}
          · {formatMoney(q?.grand_total)}
        </Button>
      }
    >
      <div className="card flat" style={{ background: 'var(--bg)', border: 'none', marginBottom: 14 }}>
        <b>{venueName}</b> – {courtName}
        <div className="small muted">
          {dowLong(date)}, {formatDate(date)} · {formatHourRange(selection.start, selection.end)} (
          {selection.end - selection.start} giờ)
        </div>
      </div>

      <div className="grid grid-2" style={{ gap: 10 }}>
        <Field label="Tên người đặt">
          <TextInput
            value={form.customer_name}
            onChange={(e) => {
              setForm({ ...form, customer_name: e.target.value });
            }}
          />
        </Field>
        <Field label="Số điện thoại">
          <TextInput
            value={form.customer_phone}
            inputMode="tel"
            onChange={(e) => {
              setForm({ ...form, customer_phone: e.target.value });
            }}
          />
        </Field>
      </div>

      <Field label="Lặp lại hàng tuần" hint="Đặt cố định cùng giờ trong nhiều tuần liên tiếp">
        <Select
          value={form.repeat_weeks}
          onChange={(e) => {
            setForm({ ...form, repeat_weeks: Number(e.target.value) });
          }}
        >
          {[1, 2, 4, 6, 8].map((w) => (
            <option key={w} value={w}>
              {w === 1 ? 'Chỉ 1 buổi' : `${w} tuần`}
            </option>
          ))}
        </Select>
      </Field>
      {unavailable.length > 0 && (
        <p className="small" style={{ color: 'var(--danger)' }}>
          Đã có người đặt vào: {unavailable.map((s) => formatDate(s.date)).join(', ')}. Hãy giảm số tuần hoặc
          chọn giờ khác.
        </p>
      )}

      <Field label="Mã giảm giá">
        <div className="row nowrap">
          <TextInput
            value={form.voucher}
            placeholder="VD: SANGO10"
            onChange={(e) => {
              setForm({ ...form, voucher: e.target.value.toUpperCase() });
            }}
          />
          <Button
            variant="secondary"
            onClick={() => {
              setForm({ ...form, appliedVoucher: form.voucher });
            }}
          >
            Áp dụng
          </Button>
        </div>
      </Field>
      {q?.voucher_error && form.appliedVoucher && (
        <p className="small" style={{ color: 'var(--danger)', marginTop: -8 }}>
          {q.voucher_error}
        </p>
      )}

      {addons.length > 0 && (
        <>
          <label>Thêm dịch vụ tại sân</label>
          <div className="addon-list">
            {addons.map((a) => {
              const qty = picks[a.id] ?? 0;
              const change = (delta: number): void => {
                setPicks({ ...picks, [a.id]: Math.max(0, Math.min(20, qty + delta)) });
              };
              return (
                <div key={a.id} className={cn('addon-row', qty > 0 && 'on')}>
                  <span>
                    <b>{a.name}</b>
                    <span className="small muted"> · {formatMoney(a.price)}</span>
                  </span>
                  <span className="qty">
                    <button
                      type="button"
                      aria-label="Bớt"
                      disabled={qty === 0}
                      onClick={() => {
                        change(-1);
                      }}
                    >
                      <Minus size={14} />
                    </button>
                    <b>{qty}</b>
                    <button
                      type="button"
                      aria-label="Thêm"
                      onClick={() => {
                        change(1);
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}

      <label>Thanh toán</label>
      {methods.map((m) => (
        <label key={m.key} className={cn('pay-option', form.payment_method === m.key && 'on')}>
          <input
            type="radio"
            name="pay"
            checked={form.payment_method === m.key}
            onChange={() => {
              setForm({ ...form, payment_method: m.key });
            }}
          />
          <span>
            <b>{m.label}</b>
            <br />
            <span className="small muted">{m.hint}</span>
          </span>
        </label>
      ))}

      <Field label="Ghi chú cho chủ sân">
        <TextArea
          rows={2}
          value={form.note}
          onChange={(e) => {
            setForm({ ...form, note: e.target.value });
          }}
        />
      </Field>

      {q && (
        <div>
          <div className="summary-line">
            <span>Tiền sân{q.sessions.length > 1 ? ` (${q.sessions.length} buổi)` : ''}</span>
            <span>{formatMoney(q.sessions.reduce((s, x) => s + x.subtotal, 0))}</span>
          </div>
          {q.discount > 0 && (
            <div className="summary-line" style={{ color: 'var(--brand-600)' }}>
              <span>Giảm giá ({form.appliedVoucher})</span>
              <span>−{formatMoney(q.discount)}</span>
            </div>
          )}
          {q.addons_total > 0 && (
            <div className="summary-line">
              <span>Dịch vụ bán thêm</span>
              <span>{formatMoney(q.addons_total)}</span>
            </div>
          )}
          {q.plus_member && (
            <div className="summary-line" style={{ color: 'var(--brand-600)' }}>
              <span className="icon-text">
                <Star size={14} /> Hội viên SanGo+: miễn phí tiện ích
              </span>
              <span>0đ</span>
            </div>
          )}
          {q.service_fee > 0 && membership && (
            <p className="tiny faint" style={{ margin: '2px 0 6px' }}>
              <Link to="/plus" onClick={onClose}>
                Tham gia SanGo+
              </Link>{' '}
              để được miễn phí tiện ích mọi đơn.
            </p>
          )}
          {q.service_fee > 0 && (
            <div className="summary-line">
              <span title="Phí duy trì hệ thống đặt sân online, không hoàn lại khi huỷ">
                Phí tiện ích <span className="faint tiny">(không hoàn khi huỷ)</span>
              </span>
              <span>{formatMoney(q.service_fee)}</span>
            </div>
          )}
          <div className="summary-line total">
            <span>Tổng thanh toán</span>
            <span className="price">{formatMoney(q.grand_total)}</span>
          </div>
        </div>
      )}
    </Modal>
  );
}

function BookingSuccess({ result, onClose }: { result: CreateBookingResponse; onClose: () => void }) {
  const confirmed = result.status === 'confirmed';
  return (
    <Modal title={confirmed ? 'Đặt sân thành công!' : 'Đã gửi yêu cầu đặt sân'} onClose={onClose}>
      <div className="success-icon">{confirmed ? <CircleCheck size={34} /> : <Hourglass size={30} />}</div>
      <p className="center">
        {confirmed
          ? 'Sân đã được giữ cho bạn. Hẹn gặp bạn ở sân!'
          : 'Chủ sân sẽ xác nhận sớm. Bạn sẽ nhận thông báo khi đơn được xác nhận.'}
      </p>
      <div className="card flat center">
        Mã đặt sân:{' '}
        {result.bookings.map((b) => (
          <b key={b.id} style={{ marginRight: 8 }}>
            {b.code}
          </b>
        ))}
      </div>
      {result.bank_info && (
        <div className="card flat" style={{ marginTop: 12, background: 'var(--warn-50)', border: 'none' }}>
          <b>Thông tin chuyển khoản</b>
          <div>{result.bank_info}</div>
          <div className="small muted">Nội dung: {result.bookings[0]?.code}</div>
        </div>
      )}
      <div style={{ marginTop: 14 }}>
        <AdBanner placement="booking_success" />
      </div>
      <div className="row" style={{ marginTop: 16, justifyContent: 'center' }}>
        <Link to="/bookings" className="btn">
          Xem lịch của tôi
        </Link>
        <Button variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </Modal>
  );
}
