import type { AdminPermission, FeatureKey } from '@sango/shared';
import {
  Bell,
  Briefcase,
  Building2,
  GraduationCap,
  KeyRound,
  ShoppingBag,
  ToggleRight,
  ClipboardList,
  Landmark,
  LayoutDashboard,
  Megaphone,
  SearchX,
  Settings,
  Star,
  Ticket,
  TrendingUp,
  Users,
  Warehouse,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/shared/auth/AuthProvider';
import { DashboardLayout, type NavItem } from '@/shared/layouts/DashboardLayout';
import { StaffGate } from '@/shared/layouts/StaffGate';
import { useMeta } from '@/shared/hooks/useMeta';
import { EmptyState } from '@/shared/ui/EmptyState';
import { adminApi, adminKeys } from './api';
import { DashboardPage } from './pages/DashboardPage';
import { lazyPage } from '@/shared/lib/lazy-page';

const AccessPage = lazyPage(() => import('./pages/AccessPage'), 'AccessPage');
const AdsPage = lazyPage(() => import('./pages/AdsPage'), 'AdsPage');
const AffiliatePage = lazyPage(() => import('./pages/AffiliatePage'), 'AffiliatePage');
const BookingsPage = lazyPage(() => import('./pages/BookingsPage'), 'BookingsPage');
const CoachesPage = lazyPage(() => import('./pages/CoachesPage'), 'CoachesPage');
const CorporatePage = lazyPage(() => import('./pages/CorporatePage'), 'CorporatePage');
const FeaturesPage = lazyPage(() => import('./pages/FeaturesPage'), 'FeaturesPage');
const NotificationsPage = lazyPage(() => import('./pages/NotificationsPage'), 'NotificationsPage');
const OrgsPage = lazyPage(() => import('./pages/OrgsPage'), 'OrgsPage');
const PayoutsPage = lazyPage(() => import('./pages/PayoutsPage'), 'PayoutsPage');
const RevenuePage = lazyPage(() => import('./pages/RevenuePage'), 'RevenuePage');
const ReviewsPage = lazyPage(() => import('./pages/ReviewsPage'), 'ReviewsPage');
const SettingsPage = lazyPage(() => import('./pages/SettingsPage'), 'SettingsPage');
const UsersPage = lazyPage(() => import('./pages/UsersPage'), 'UsersPage');
const VenuesPage = lazyPage(() => import('./pages/VenuesPage'), 'VenuesPage');
const VouchersPage = lazyPage(() => import('./pages/VouchersPage'), 'VouchersPage');

const DEMO_ADMIN = [
  { label: 'Quản trị viên chính', phone: '0900000000', password: 'admin123' },
  { label: 'Admin phụ (CSKH)', phone: '0908888888', password: 'admin123' },
];

interface AdminNav extends NavItem {
  /** Quyền cần có (null = chỉ quản trị viên chính); bỏ trống = ai cũng thấy */
  perm?: AdminPermission | AdminPermission[] | null;
  /** Chỉ hiện khi chức năng đang bật */
  feature?: FeatureKey;
}

/** Menu admin – lọc theo quyền của quản trị viên phụ và chức năng đang bật */
function useAdminNav(): NavItem[] {
  const { unread, adminPermissions } = useAuth();
  const { features } = useMeta();
  const badges = useQuery({ queryKey: adminKeys.badges, queryFn: adminApi.badges, refetchInterval: 60_000 });
  const items: AdminNav[] = [
    { to: '/', icon: LayoutDashboard, label: 'Tổng quan', perm: 'dashboard' },
    {
      to: '/revenue',
      icon: TrendingUp,
      label: 'Doanh thu sàn',
      count: badges.data?.pendingInvoices,
      perm: ['revenue', 'invoices'],
    },
    { to: '/ads', icon: Megaphone, label: 'Banner nhãn hàng', perm: 'ads' },
    {
      to: '/affiliate',
      icon: ShoppingBag,
      label: 'Affiliate dụng cụ',
      perm: 'affiliate',
      feature: 'affiliate',
    },
    { to: '/orgs', icon: Building2, label: 'Tổ chức', perm: 'orgs' },
    { to: '/venues', icon: Warehouse, label: 'Cụm sân', count: badges.data?.pendingVenues, perm: 'venues' },
    { to: '/coaches', icon: GraduationCap, label: 'Huấn luyện viên', perm: 'coaches', feature: 'coaches' },
    { to: '/corporate', icon: Briefcase, label: 'Doanh nghiệp', perm: 'corporate', feature: 'corporate' },
    { to: '/users', icon: Users, label: 'Người dùng', perm: 'users' },
    { to: '/bookings', icon: ClipboardList, label: 'Đơn đặt', perm: 'bookings' },
    { to: '/payouts', icon: Landmark, label: 'Đối soát', perm: 'payouts' },
    { to: '/vouchers', icon: Ticket, label: 'Mã giảm giá', perm: 'vouchers' },
    { to: '/reviews', icon: Star, label: 'Đánh giá', perm: 'reviews' },
    { to: '/features', icon: ToggleRight, label: 'Bật/tắt chức năng', perm: 'features' },
    { to: '/access', icon: KeyRound, label: 'Phân quyền', perm: null },
    { to: '/settings', icon: Settings, label: 'Cấu hình', perm: 'settings' },
    { to: '/notifications', icon: Bell, label: 'Thông báo', count: unread },
  ];
  return items.filter(({ perm, feature }) => {
    if (feature && !features[feature]) return false;
    if (perm === undefined || adminPermissions === null) return true;
    if (perm === null) return false;
    return (Array.isArray(perm) ? perm : [perm]).some((p) => adminPermissions.includes(p));
  });
}

function AdminShell() {
  return <DashboardLayout badge="Admin" nav={useAdminNav()} />;
}

/** Trang chủ: quản trị viên phụ không có quyền Tổng quan được chuyển tới mục đầu tiên được phép */
function HomeRoute() {
  const { adminPermissions } = useAuth();
  const nav = useAdminNav();
  if (adminPermissions === null || adminPermissions.includes('dashboard')) return <DashboardPage />;
  return <Navigate to={nav[0]?.to ?? '/notifications'} replace />;
}

export function App() {
  return (
    <StaffGate
      role="admin"
      title="Quản trị SanGo"
      subtitle="Dành cho quản trị viên nền tảng SanGo."
      pitch={{
        headline: 'Vận hành sàn đặt sân.',
        points: [
          'Duyệt cụm sân và tổ chức',
          'Theo dõi doanh thu theo nguồn',
          'Xác nhận hoá đơn dịch vụ',
          'Đối soát với chủ sân hằng tháng',
        ],
      }}
      demoAccounts={DEMO_ADMIN}
    >
      <Routes>
        <Route element={<AdminShell />}>
          <Route index element={<HomeRoute />} />
          <Route path="revenue" element={<RevenuePage />} />
          <Route path="ads" element={<AdsPage />} />
          <Route path="affiliate" element={<AffiliatePage />} />
          <Route path="coaches" element={<CoachesPage />} />
          <Route path="corporate" element={<CorporatePage />} />
          <Route path="features" element={<FeaturesPage />} />
          <Route path="access" element={<AccessPage />} />
          <Route path="orgs" element={<OrgsPage />} />
          <Route path="venues" element={<VenuesPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="payouts" element={<PayoutsPage />} />
          <Route path="vouchers" element={<VouchersPage />} />
          <Route path="reviews" element={<ReviewsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="*" element={<EmptyState icon={SearchX} text="Không tìm thấy trang" />} />
        </Route>
      </Routes>
    </StaffGate>
  );
}
