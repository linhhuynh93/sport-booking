import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  CalendarRange,
  ClipboardList,
  Gem,
  Globe,
  LayoutDashboard,
  Landmark,
  SearchX,
  Star,
  Ticket,
  Trophy,
  UserCog,
  Users,
  Warehouse,
} from 'lucide-react';
import { Route, Routes } from 'react-router-dom';
import { useAuth } from '@/shared/auth/AuthProvider';
import { DashboardLayout, type NavItem } from '@/shared/layouts/DashboardLayout';
import { StaffGate } from '@/shared/layouts/StaffGate';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ownerApi, ownerKeys } from './api';
import { OrgProvider, useOrg } from './org/OrgProvider';
import { OrgSwitcher } from './org/OrgSwitcher';
import type { Permission } from './org/permissions';
import { RequirePermission } from './org/RequirePermission';
import { DashboardPage } from './pages/DashboardPage';
import { SchedulePage } from './pages/SchedulePage';
import { useFeature } from '@/shared/hooks/useMeta';
import { lazyPage } from '@/shared/lib/lazy-page';

const BillingPage = lazyPage(() => import('./pages/BillingPage'), 'BillingPage');
const BookingsPage = lazyPage(() => import('./pages/BookingsPage'), 'BookingsPage');
const CustomersPage = lazyPage(() => import('./pages/CustomersPage'), 'CustomersPage');
const MembersPage = lazyPage(() => import('./pages/MembersPage'), 'MembersPage');
const NotificationsPage = lazyPage(() => import('./pages/NotificationsPage'), 'NotificationsPage');
const OrgSettingsPage = lazyPage(() => import('./pages/OrgSettingsPage'), 'OrgSettingsPage');
const PayoutsPage = lazyPage(() => import('./pages/PayoutsPage'), 'PayoutsPage');
const ReviewsPage = lazyPage(() => import('./pages/ReviewsPage'), 'ReviewsPage');
const TournamentsPage = lazyPage(() => import('./pages/TournamentsPage'), 'TournamentsPage');
const VenuesPage = lazyPage(() => import('./pages/VenuesPage'), 'VenuesPage');
const VouchersPage = lazyPage(() => import('./pages/VouchersPage'), 'VouchersPage');

const DEMO_ACCOUNTS = [
  { label: 'Chủ', phone: '0911111111', password: 'owner123' },
  { label: 'Quản lý', phone: '0901111111', password: 'staff123' },
  { label: 'Nhân viên', phone: '0902222222', password: 'staff123' },
];

type NavEntry = NavItem & { permission?: Permission };

function OwnerShell() {
  const { unread } = useAuth();
  const { can, org } = useOrg();
  const tournaments = useFeature('tournaments');
  const pending = useQuery({
    queryKey: ownerKeys.bookings({ status: 'pending' }),
    queryFn: () => ownerApi.bookings({ status: 'pending' }),
    refetchInterval: 30_000,
    enabled: can('bookings.view'),
  });
  const entries: NavEntry[] = [
    { to: '/', icon: LayoutDashboard, label: 'Tổng quan', permission: 'stats' },
    { to: can('stats') ? '/schedule' : '/', icon: CalendarRange, label: 'Lịch sân', permission: 'schedule' },
    {
      to: '/bookings',
      icon: ClipboardList,
      label: 'Đơn đặt',
      count: pending.data?.length,
      permission: 'bookings.view',
    },
    { to: '/venues', icon: Warehouse, label: 'Cụm sân' },
    { to: '/customers', icon: Users, label: 'Khách hàng', permission: 'customers' },
    { to: '/vouchers', icon: Ticket, label: 'Mã giảm giá', permission: 'vouchers' },
    { to: '/reviews', icon: Star, label: 'Đánh giá', permission: 'reviews' },
    ...(tournaments
      ? [{ to: '/tournaments', icon: Trophy, label: 'Giải đấu', permission: 'tournaments' as const }]
      : []),
    { to: '/payouts', icon: Landmark, label: 'Đối soát', permission: 'payouts' },
    { to: '/members', icon: UserCog, label: 'Thành viên' },
    { to: '/org', icon: Globe, label: 'Tổ chức & website', permission: 'org.settings' },
    { to: '/billing', icon: Gem, label: 'Gói dịch vụ', permission: 'billing' },
    { to: '/notifications', icon: Bell, label: 'Thông báo', count: unread },
  ];
  const nav = entries.filter((e) => !e.permission || can(e.permission));
  return <DashboardLayout key={org.id} badge="Chủ sân" nav={nav} top={<OrgSwitcher />} />;
}

/** Trang chủ: chủ/quản lý xem tổng quan, nhân viên vào thẳng lịch sân */
function HomePage() {
  const { can } = useOrg();
  if (can('stats')) return <DashboardPage />;
  if (can('schedule')) return <SchedulePage />;
  return <BookingsPage />;
}

const guarded = (permission: Permission, page: React.ReactNode) => (
  <RequirePermission permission={permission}>{page}</RequirePermission>
);

export function App() {
  return (
    <StaffGate
      role="owner"
      title="Kênh chủ sân"
      subtitle="Đăng nhập để quản lý lịch sân, đơn đặt và doanh thu."
      pitch={{
        headline: 'Lấp kín giờ trống, bớt nghe điện thoại.',
        points: [
          'Khách tự xem giờ trống và đặt 24/7',
          'Lịch sân, khách vãng lai, nhân viên trong một màn hình',
          'Website đặt sân riêng mang thương hiệu của bạn',
          'Miễn phí để bắt đầu – chỉ trả phí khi có khách online',
        ],
      }}
      demoAccounts={DEMO_ACCOUNTS}
    >
      <OrgProvider>
        <Routes>
          <Route element={<OwnerShell />}>
            <Route index element={<HomePage />} />
            <Route path="schedule" element={<SchedulePage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="venues" element={<VenuesPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="vouchers" element={guarded('vouchers', <VouchersPage />)} />
            <Route path="reviews" element={guarded('reviews', <ReviewsPage />)} />
            <Route path="tournaments" element={guarded('tournaments', <TournamentsPage />)} />
            <Route path="payouts" element={guarded('payouts', <PayoutsPage />)} />
            <Route path="members" element={<MembersPage />} />
            <Route path="org" element={guarded('org.settings', <OrgSettingsPage />)} />
            <Route path="billing" element={guarded('billing', <BillingPage />)} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="*" element={<EmptyState icon={SearchX} text="Không tìm thấy trang" />} />
          </Route>
        </Routes>
      </OrgProvider>
    </StaffGate>
  );
}
