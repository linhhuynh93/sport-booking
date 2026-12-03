import type { BookingView } from '@sango/shared';
import { CalendarDays } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMeta } from '@/shared/hooks/useMeta';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { Tabs } from '@/shared/ui/Tabs';
import { useToast } from '@/shared/ui/Toast';
import { playerApi, playerKeys } from '../api';
import { BookingItem, type BookingAction } from '../components/BookingItem';
import { CreateMatchModal } from '../components/CreateMatchModal';
import { ReviewModal } from '../components/ReviewModal';

type Tab = 'upcoming' | 'past' | 'cancelled';

export function MyBookingsPage() {
  const { now, settings } = useMeta();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [action, setAction] = useState<{ type: BookingAction; booking: BookingView } | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: playerKeys.myBookings,
    queryFn: playerApi.myBookings,
  });

  const isFuture = (b: BookingView): boolean =>
    b.date > now.date || (b.date === now.date && b.end_hour > now.hour);
  const groups: Record<Tab, BookingView[]> = {
    upcoming: data.filter((b) => (b.status === 'pending' || b.status === 'confirmed') && isFuture(b)),
    past: data.filter((b) => b.status === 'completed' || b.status === 'no_show'),
    cancelled: data.filter((b) => b.status === 'cancelled'),
  };
  const shown = tab === 'upcoming' ? [...groups.upcoming].reverse() : groups[tab];

  const close = (): void => {
    setAction(null);
  };
  const cancel = async (reason: string): Promise<void> => {
    if (!action) return;
    try {
      const res = await playerApi.cancel(action.booking.id, reason);
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: playerKeys.myBookings });
    } catch (e) {
      toast.error(e);
      throw e;
    }
  };

  return (
    <div className="container page">
      <h1>Lịch đặt sân của tôi</h1>
      <Tabs
        items={[
          { value: 'upcoming', label: 'Sắp tới', count: groups.upcoming.length },
          { value: 'past', label: 'Đã chơi', count: groups.past.length },
          { value: 'cancelled', label: 'Đã huỷ', count: groups.cancelled.length },
        ]}
        value={tab}
        onChange={setTab}
      />
      {isLoading && <Loading />}
      {!isLoading && shown.length === 0 && (
        <EmptyState icon={CalendarDays} text="Chưa có lịch nào ở đây">
          <Link to="/" className="btn">
            Tìm sân ngay
          </Link>
        </EmptyState>
      )}
      <div className="stack">
        {shown.map((b) => (
          <BookingItem
            key={b.id}
            booking={b}
            onAction={(type, booking) => {
              setAction({ type, booking });
            }}
          />
        ))}
      </div>

      {action?.type === 'cancel' && (
        <ConfirmDialog
          title={`Huỷ đơn ${action.booking.code}?`}
          message={`Huỷ trước ${String(settings.full_refund_hours)} giờ được hoàn 100%, sau đó hoàn 50%. Không thể huỷ khi còn dưới ${String(settings.cancel_min_hours)} giờ.`}
          confirmText="Huỷ đặt sân"
          danger
          reasonPlaceholder="Lý do huỷ (không bắt buộc)"
          onConfirm={cancel}
          onClose={close}
        />
      )}
      {action?.type === 'review' && <ReviewModal booking={action.booking} onClose={close} />}
      {action?.type === 'match' && <CreateMatchModal booking={action.booking} onClose={close} />}
    </div>
  );
}
