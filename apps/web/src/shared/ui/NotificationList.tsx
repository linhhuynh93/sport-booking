import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { commonApi, queryKeys } from '../api/common';
import { useApiMutation } from '../hooks/useApiMutation';
import { cn } from '../lib/format';
import { timeAgo } from '../lib/date';
import { EmptyState } from './EmptyState';
import { Loading } from './Spinner';

/**
 * Danh sách thông báo; tự đánh dấu đã đọc khi mở.
 * `stripPrefix` bỏ tiền tố site (vd. '/owner') vì router mỗi site có basename riêng.
 */
/** Tiêu đề thông báo cũ có emoji ở đầu – bỏ đi cho gọn */
const stripEmoji = (text: string): string => text.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '');

export function NotificationList({ stripPrefix = '' }: { stripPrefix?: string }) {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.notifications,
    queryFn: commonApi.notifications,
  });
  const markRead = useApiMutation(commonApi.readAllNotifications, { invalidate: [queryKeys.me] });
  const hasUnread = data?.some((n) => !n.read) ?? false;

  useEffect(() => {
    if (hasUnread) markRead.mutate();
    // chỉ chạy khi trạng thái "có thông báo chưa đọc" thay đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasUnread]);

  if (isLoading) return <Loading />;
  if (!data?.length) return <EmptyState icon={Bell} text="Chưa có thông báo nào" />;

  return (
    <div className="stack">
      {data.map((n) => {
        const link =
          stripPrefix && n.link.startsWith(stripPrefix) ? n.link.slice(stripPrefix.length) || '/' : n.link;
        return (
          <Link key={n.id} to={link || '/'} className={cn('notif', !n.read && 'unread')}>
            <div>
              <b>{stripEmoji(n.title)}</b>
            </div>
            <div className="small muted">{n.body}</div>
            <div className="tiny faint">{timeAgo(n.created_at)}</div>
          </Link>
        );
      })}
    </div>
  );
}
