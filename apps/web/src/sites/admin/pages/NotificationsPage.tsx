import { PageHeader } from '@/shared/layouts/DashboardLayout';
import { NotificationList } from '@/shared/ui/NotificationList';

export function NotificationsPage() {
  return (
    <>
      <PageHeader title="Thông báo" />
      <NotificationList stripPrefix="/admin" />
    </>
  );
}
