import { NotificationList } from '@/shared/ui/NotificationList';

export function NotificationsPage() {
  return (
    <div className="container page" style={{ maxWidth: 720 }}>
      <h1>Thông báo</h1>
      <NotificationList />
    </div>
  );
}
