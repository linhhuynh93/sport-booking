import { Star } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { timeAgo } from '@/shared/lib/date';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { useConfirm } from '@/shared/ui/Confirm';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { Stars } from '@/shared/ui/Stars';
import { adminApi, adminKeys } from '../api';

export function ReviewsPage() {
  const confirm = useConfirm();
  const { data = [], isLoading } = useQuery({ queryKey: adminKeys.reviews, queryFn: adminApi.reviews });
  const hide = useApiMutation(
    ({ id, hidden }: { id: number; hidden: boolean }) => adminApi.hideReview(id, hidden),
    {
      success: 'Đã cập nhật đánh giá',
      invalidate: [adminKeys.reviews],
    },
  );

  return (
    <>
      <PageHeader title="Kiểm duyệt đánh giá" />
      {isLoading && <Loading />}
      {!isLoading && data.length === 0 && <EmptyState icon={Star} text="Chưa có đánh giá" />}
      <div className="stack">
        {data.map((r) => (
          <div key={r.id} className="card" style={{ opacity: r.hidden ? 0.6 : 1 }}>
            <div className="row between">
              <div>
                <b>{r.user_name}</b> đánh giá <b>{r.venue_name}</b>{' '}
                {r.hidden ? <Badge tone="red">Đã ẩn</Badge> : null}
                <div>
                  <Stars value={r.rating} /> <span className="tiny faint">{timeAgo(r.created_at)}</span>
                </div>
              </div>
              <Button
                size="sm"
                variant={r.hidden ? 'secondary' : 'ghost'}
                onClick={() => {
                  void confirm(
                    r.hidden
                      ? {
                          title: 'Hiện lại đánh giá?',
                          message: `Đánh giá của ${r.user_name} sẽ hiện lại trên trang ${r.venue_name} và được tính vào điểm.`,
                          confirmText: 'Hiện lại',
                        }
                      : {
                          title: 'Ẩn đánh giá này?',
                          message: `Đánh giá của ${r.user_name} sẽ không còn hiện trên trang ${r.venue_name} và không tính vào điểm.`,
                          confirmText: 'Ẩn đánh giá',
                          danger: true,
                        },
                  ).then((ok) => {
                    if (ok) hide.mutate({ id: r.id, hidden: !r.hidden });
                  });
                }}
              >
                {r.hidden ? 'Hiện lại' : 'Ẩn'}
              </Button>
            </div>
            {r.comment && <p style={{ margin: '6px 0' }}>{r.comment}</p>}
            {r.reply && (
              <div className="small muted reply-box">
                <b>Chủ sân:</b> {r.reply}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
