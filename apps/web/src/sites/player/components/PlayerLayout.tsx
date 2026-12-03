import { Bell, CalendarDays, Heart, Search, Users, Warehouse, type LucideIcon } from 'lucide-react';
import { useMeta } from '@/shared/hooks/useMeta';
import { InstallAppButton, PwaSupport } from './PwaSupport';
import { Suspense } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/shared/auth/AuthProvider';
import { Button } from '@/shared/ui/Button';
import { LogoMark, Wordmark } from '@/shared/ui/Logo';
import { OrgMark } from '@/shared/ui/OrgMark';
import { Loading } from '@/shared/ui/Spinner';
import { useLoginPrompt } from './LoginPrompt';
import { SiteBrand, useSiteOrg } from './SiteBrand';

interface PlayerNav {
  to: string;
  icon: LucideIcon;
  label: string;
}
const NAV: PlayerNav[] = [
  { to: '/', icon: Search, label: 'Tìm sân' },
  { to: '/matches', icon: Users, label: 'Ghép kèo' },
  { to: '/bookings', icon: CalendarDays, label: 'Lịch của tôi' },
  { to: '/favorites', icon: Heart, label: 'Yêu thích' },
];
/** Website riêng của tổ chức: không có ghép kèo toàn sàn */
const SITE_NAV: PlayerNav[] = [
  { to: '/', icon: Warehouse, label: 'Sân của chúng tôi' },
  { to: '/bookings', icon: CalendarDays, label: 'Lịch của tôi' },
  { to: '/favorites', icon: Heart, label: 'Yêu thích' },
];

const initials = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

export function PlayerLayout() {
  const { user, unread } = useAuth();
  const { openLogin } = useLoginPrompt();
  const site = useSiteOrg();
  const { features, site_urls } = useMeta();
  const nav = site ? SITE_NAV : NAV;
  // mục menu theo chức năng đang bật (chỉ hiện ở thanh menu trên, thanh dưới giữ 4 mục chính)
  const extra: { to: string; label: string }[] = [
    ...(features.tournaments ? [{ to: '/tournaments', label: 'Giải đấu' }] : []),
    ...(features.coaches && !site ? [{ to: '/coaches', label: 'HLV' }] : []),
    ...(features.membership && !site ? [{ to: '/plus', label: 'SanGo+' }] : []),
  ];
  const navClass = ({ isActive }: { isActive: boolean }): string => (isActive ? 'active' : '');

  return (
    <>
      <SiteBrand />
      <PwaSupport />
      <header className="header">
        <div className="container">
          <Link to="/" className="brand">
            {site ? (
              <>
                <OrgMark name={site.name} color={site.brand_color} />
                {site.name}
              </>
            ) : (
              <Wordmark />
            )}
          </Link>
          <nav className="nav">
            {[...nav, ...extra].map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="right-side">
            {user ? (
              <>
                <Link to="/notifications" className="btn ghost icon-only bell" aria-label="Thông báo">
                  <Bell size={19} />
                  {unread > 0 && <span className="dot">{unread}</span>}
                </Link>
                <Link to="/account" className="account-btn">
                  <span className="avatar">{initials(user.name)}</span>
                  <span className="name">{user.name.split(' ').pop()}</span>
                </Link>
              </>
            ) : (
              <Button size="sm" onClick={openLogin}>
                Đăng nhập
              </Button>
            )}
          </div>
        </div>
      </header>

      <Suspense fallback={<Loading />}>
        <Outlet />
      </Suspense>

      <footer className="site-footer theme-dark">
        <div className="container">
          {site ? (
            <div className="row between">
              <span>
                © {site.name}
                {site.phone && ` · Hotline ${site.phone}`}
              </span>
              <span className="icon-text faint">
                Vận hành bởi <LogoMark size={16} /> SanGo
              </span>
            </div>
          ) : (
            <>
              <div className="footer-grid">
                <div>
                  <Wordmark size={24} />
                  <p style={{ marginTop: 10, maxWidth: 360 }}>
                    Tìm sân trống và đặt ngay – bóng đá, cầu lông, tennis, pickleball… ở TP.HCM. Không cần gọi
                    điện hỏi giờ.
                  </p>
                </div>
                <div>
                  <h4>Người chơi</h4>
                  <Link to="/">Tìm sân</Link>
                  <Link to="/matches">Ghép kèo</Link>
                  <Link to="/bookings">Lịch của tôi</Link>
                  {extra.map((x) => (
                    <Link key={x.to} to={x.to}>
                      {x.label}
                    </Link>
                  ))}
                  <InstallAppButton />
                </div>
                <div>
                  <h4>Chủ sân</h4>
                  <a href={site_urls.owner}>Đăng ký cho thuê sân</a>
                  <a href={`${site_urls.owner}/billing`}>Bảng giá dịch vụ</a>
                  <a href={site_urls.owner}>Đăng nhập quản lý</a>
                </div>
              </div>
              <div className="footer-bottom">
                © {new Date().getFullYear()} SanGo · Kết nối người chơi & chủ sân
              </div>
            </>
          )}
        </div>
      </footer>

      <nav className="bottom-nav">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'} className={navClass}>
            <Icon size={21} strokeWidth={1.9} />
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
