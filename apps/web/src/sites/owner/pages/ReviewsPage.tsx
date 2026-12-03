import type { Review } from '@sango/shared';
import { Star } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { useApiMutation } from '@/shared/hooks/useApiMutation';
import { timeAgo } from '@/shared/lib/date';
import { Badge } from '@/shared/ui/Badges';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { TextArea } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { Stars } from '@/shared/ui/Stars';
import { ownerApi, ownerKeys } from '../api';

export function ReviewsPage() {
  const { data = [], isLoading } = useQuery({ queryKey: ownerKeys.reviews, queryFn: ownerApi.reviews });
  const avg = data.length ? data.reduce((s, r) => s + r.rating, 0) / data.length : null;

  return (
    <>
      <PageHeader title="Đánh giá" />
      {avg !== null && (
        <div className="card row">
          <span style={{ fontSize: '2rem', fontWeight: 700 }}>{avg.toFixed(1)}</span>
          <div>
            <Stars value={avg} />
            <div className="small muted">{data.length} đánh giá</div>
          </div>
        </div>
      )}
      {isLoading && <Loading />}
      {!isLoading && data.length === 0 && <EmptyState icon={Star} text="Chưa có đánh giá nào" />}
      <div className="stack">
        {data.map((r) => (
          <ReviewItem key={r.id} review={r} />
        ))}
      </div>
    </>
  );
}

function ReviewItem({ review: r }: { review: Review }) {
  const [editing, setEditing] = useState(false);
  const [reply, setReply] = useState(r.reply ?? '');
  const save = useApiMutation(() => ownerApi.reply(r.id, reply), {
    success: 'Đã trả lời',
    invalidate: [ownerKeys.reviews],
    onSuccess: () => {
      setEditing(false);
    },
  });

  return (
    <div className="card">
      <div className="row between">
        <div>
          <b>{r.user_name}</b> · <span className="small muted">{r.venue_name}</span>{' '}
          {r.hidden ? <Badge tone="red">Đã bị ẩn</Badge> : null}
        </div>
        <span className="tiny faint">{timeAgo(r.created_at)}</span>
      </div>
      <Stars value={r.rating} />
      {r.comment && <p style={{ margin: '6px 0' }}>{r.comment}</p>}
      {editing ? (
        <div className="stack">
          <TextArea
            rows={2}
            value={reply}
            placeholder="Cảm ơn bạn đã ủng hộ sân…"
            onChange={(e) => {
              setReply(e.target.value);
            }}
          />
          <div className="row">
            <Button
              size="sm"
              loading={save.isPending}
              onClick={() => {
                save.mutate();
              }}
            >
              Gửi
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditing(false);
              }}
            >
              Huỷ
            </Button>
          </div>
        </div>
      ) : (
        <>
          {r.reply && (
            <div className="small muted reply-box">
              <b>Bạn đã trả lời:</b> {r.reply}
            </div>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditing(true);
            }}
          >
            {r.reply ? 'Sửa trả lời' : 'Trả lời'}
          </Button>
        </>
      )}
    </div>
  );
}
