import type { BookingView } from '@sango/shared';
import { useState } from 'react';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { Button } from '@/shared/ui/Button';
import { Field, TextArea } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { StarInput } from '@/shared/ui/Stars';
import { playerApi, playerKeys } from '../api';

export function ReviewModal({ booking, onClose }: { booking: BookingView; onClose: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const send = useApiMutation(() => playerApi.review({ booking_id: booking.id, rating, comment }), {
    success: 'Cảm ơn bạn đã đánh giá!',
    invalidate: [playerKeys.myBookings, playerKeys.venueAll],
    onSuccess: onClose,
  });

  return (
    <Modal
      title={`Đánh giá ${booking.venue_name}`}
      onClose={onClose}
      footer={
        <Button
          block
          loading={send.isPending}
          onClick={() => {
            send.mutate();
          }}
        >
          Gửi đánh giá
        </Button>
      }
    >
      <div className="center" style={{ marginBottom: 12 }}>
        <StarInput value={rating} onChange={setRating} />
      </div>
      <Field label="Nhận xét">
        <TextArea
          rows={3}
          value={comment}
          placeholder="Sân, dịch vụ, chủ sân thế nào?"
          onChange={(e) => {
            setComment(e.target.value);
          }}
        />
      </Field>
    </Modal>
  );
}
