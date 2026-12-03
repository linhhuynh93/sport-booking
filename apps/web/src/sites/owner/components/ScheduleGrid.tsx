import type { BookingView, Schedule } from '@sango/shared';
import { range } from '@/shared/lib/date';
import { cn } from '@/shared/lib/format';

interface ScheduleGridProps {
  schedule: Schedule;
  onEmptyClick: (courtId: number, hour: number) => void;
  onBookingClick: (booking: BookingView) => void;
}

/** Lịch sân × giờ cho chủ sân: ô trống bấm để thêm khách vãng lai, ô có đơn bấm để xem chi tiết */
export function ScheduleGrid({ schedule, onEmptyClick, onBookingClick }: ScheduleGridProps) {
  const { venue, courts, bookings, date, now } = schedule;
  const hours = range(venue.open_hour, venue.close_hour);
  const isPast = (h: number): boolean => date < now.date || (date === now.date && h < now.hour);

  return (
    <div className="slot-grid">
      <table>
        <thead>
          <tr>
            <th />
            {hours.map((h) => (
              <th key={h}>{h}h</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {courts.map((court) => {
            const courtBookings = bookings.filter((b) => b.court_id === court.id);
            const cells = [];
            for (let h = venue.open_hour; h < venue.close_hour;) {
              const booking = courtBookings.find((b) => b.start_hour <= h && h < b.end_hour);
              if (booking) {
                const span = Math.min(booking.end_hour, venue.close_hour) - h;
                cells.push(
                  <td key={h} colSpan={span}>
                    <button
                      type="button"
                      className={cn(
                        'sched-cell booked',
                        booking.source,
                        booking.status === 'pending' && 'pending',
                        booking.status === 'completed' && 'completed',
                      )}
                      style={{ width: '100%' }}
                      onClick={() => {
                        onBookingClick(booking);
                      }}
                    >
                      {booking.source === 'block' ? 'Khoá sân' : booking.customer_name}
                      <br />
                      <span style={{ fontWeight: 400 }}>
                        {booking.start_hour}–{booking.end_hour}h
                      </span>
                    </button>
                  </td>,
                );
                h += span;
              } else {
                const hour = h;
                const past = isPast(hour);
                cells.push(
                  <td key={hour}>
                    <button
                      type="button"
                      className={cn('sched-cell', past && 'past')}
                      disabled={past}
                      title={`${court.name} ${String(hour)}:00`}
                      onClick={() => {
                        onEmptyClick(court.id, hour);
                      }}
                    />
                  </td>,
                );
                h += 1;
              }
            }
            return (
              <tr key={court.id}>
                <th className="court">{court.name}</th>
                {cells}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
