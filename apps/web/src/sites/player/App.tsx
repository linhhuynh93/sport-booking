import { SearchX } from 'lucide-react';
import { Route, Routes } from 'react-router-dom';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PlayerLayout } from './components/PlayerLayout';
import { RequireLogin } from './components/RequireLogin';
import { useSiteOrg } from './components/SiteBrand';
import { AccountPage } from './pages/AccountPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { HomePage } from './pages/HomePage';
import { MatchesPage } from './pages/MatchesPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { OrgPage } from './pages/OrgPage';
import { VenuePage } from './pages/VenuePage';
import { CoachesPage } from './pages/CoachesPage';
import { PlusPage } from './pages/PlusPage';
import { TournamentsPage } from './pages/TournamentsPage';
import { useMeta } from '@/shared/hooks/useMeta';

export function App() {
  // website riêng của tổ chức: trang chủ là trang tổ chức
  const site = useSiteOrg();
  const { features } = useMeta();
  return (
    <Routes>
      <Route element={<PlayerLayout />}>
        <Route index element={site ? <OrgPage /> : <HomePage />} />
        <Route path="o/:slug" element={<OrgPage />} />
        <Route path="venues/:id" element={<VenuePage />} />
        <Route path="matches" element={<MatchesPage />} />
        {features.tournaments && <Route path="tournaments" element={<TournamentsPage />} />}
        {features.coaches && !site && <Route path="coaches" element={<CoachesPage />} />}
        {features.membership && !site && (
          <Route
            path="plus"
            element={
              <RequireLogin>
                <PlusPage />
              </RequireLogin>
            }
          />
        )}
        <Route
          path="bookings"
          element={
            <RequireLogin>
              <MyBookingsPage />
            </RequireLogin>
          }
        />
        <Route
          path="favorites"
          element={
            <RequireLogin>
              <FavoritesPage />
            </RequireLogin>
          }
        />
        <Route
          path="notifications"
          element={
            <RequireLogin>
              <NotificationsPage />
            </RequireLogin>
          }
        />
        <Route
          path="account"
          element={
            <RequireLogin>
              <AccountPage />
            </RequireLogin>
          }
        />
        <Route path="*" element={<EmptyState icon={SearchX} text="Không tìm thấy trang" />} />
      </Route>
    </Routes>
  );
}
