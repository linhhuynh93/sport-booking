import type { VenueSearchQuery } from '@sango/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Clock3,
  Percent,
  SearchX,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMeta } from '@/shared/hooks/useMeta';
import { formatDateLabel } from '@/shared/lib/date';
import { formatMoney } from '@/shared/lib/format';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Select } from '@/shared/ui/Field';
import { Loading } from '@/shared/ui/Spinner';
import { CourtArt, SportTag } from '@/shared/ui/Sport';
import { useToast } from '@/shared/ui/Toast';
import { playerApi, playerKeys } from '../api';
import { AdBanner } from '../components/AdBanner';
import { SearchPanel } from '../components/SearchPanel';
import { VenueCard } from '../components/VenueCard';

function resultTitle(query: VenueSearchQuery, today: string): string {
  if (query.date) {
    const at = query.hour !== undefined ? ` lúc ${String(query.hour)}h` : '';
    return `Còn trống ${formatDateLabel(query.date, today).toLowerCase()}${at}`;
  }
  const filtered = [query.q, query.district, query.sport].some(Boolean);
  return filtered ? 'Kết quả tìm kiếm' : 'Sân được đặt nhiều';
}

export function HomePage() {
  const { today, site_urls } = useMeta();
  const toast = useToast();
  const [query, setQuery] = useState<VenueSearchQuery>({});
  const [locating, setLocating] = useState(false);
  const deferredQuery = useDeferredValue(query); // không gọi API mỗi lần gõ phím

  const venues = useQuery({
    queryKey: playerKeys.venues(deferredQuery),
    queryFn: () => playerApi.searchVenues(deferredQuery),
    placeholderData: keepPreviousData,
  });
  const matches = useQuery({ queryKey: playerKeys.matches({}), queryFn: () => playerApi.matches({}) });

  const findNearMe = (): void => {
    if (!('geolocation' in navigator)) {
      toast.info('Trình duyệt không hỗ trợ định vị');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setQuery((q) => ({ ...q, lat: pos.coords.latitude, lng: pos.coords.longitude, sort: 'distance' }));
        toast.success('Đã sắp xếp theo khoảng cách gần bạn');
      },
      () => {
        setLocating(false);
        toast.info('Không lấy được vị trí. Hãy cho phép quyền định vị trên trình duyệt.');
      },
      { timeout: 8000 },
    );
  };

  const list = venues.data ?? [];
  const title = resultTitle(query, today);

  return (
    <>
      <section className="hero">
        <div className="hero-media">
          <CourtArt sport={query.sport?.length ? query.sport : 'football7'} />
          <div className="hero-panel">
            <span className="eyebrow">Chào mừng đến SanGo</span>
            <h1>
              Đặt sân.
              <br />
              Ra sân.
            </h1>
            <p>
              {list.length || 'Các'} cụm sân ở TP.HCM đang nhận đặt online. Xem giờ trống thật, giữ sân trong
              30 giây.
            </p>
          </div>
        </div>
        <div className="hero-chevron">
          <a href="#tim-san" className="btn dark lg">
            Tìm sân ngay
          </a>
          <Link to="/matches" className="btn secondary lg">
            Ghép kèo
          </Link>
        </div>
      </section>

      <div className="container search-wrap" id="tim-san">
        <SearchPanel value={query} onChange={setQuery} onNearMe={findNearMe} locating={locating} />
      </div>

      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">Đặt nhanh</span>
            <h2>{title}</h2>
            <div className="sub">{list.length} cụm sân</div>
          </div>
          <div style={{ width: 190 }}>
            <Select
              value={query.sort ?? ''}
              aria-label="Sắp xếp"
              onChange={(e) => {
                setQuery((q) => ({ ...q, sort: e.target.value as VenueSearchQuery['sort'] }));
              }}
            >
              <option value="">Phù hợp nhất</option>
              <option value="distance">Gần nhất</option>
              <option value="price">Giá thấp nhất</option>
              <option value="rating">Đánh giá cao</option>
            </Select>
          </div>
        </div>

        {venues.isLoading && <Loading />}
        {!venues.isLoading && list.length === 0 && (
          <EmptyState icon={SearchX} text="Không có sân phù hợp. Thử bỏ bớt bộ lọc hoặc chọn giờ khác." />
        )}
        <div className="venue-grid">
          {list.map((v) => (
            <VenueCard key={v.id} venue={v} date={query.date} />
          ))}
        </div>

        <div style={{ marginTop: 24 }}>
          <AdBanner placement="home" sport={query.sport} />
        </div>

        {matches.data && matches.data.length > 0 && (
          <section>
            <div className="section-head">
              <div>
                <span className="eyebrow">Ghép kèo</span>
                <h2>Kèo đang tìm người</h2>
                <div className="sub">Thiếu người? Vào chơi cùng, chia tiền sân.</div>
              </div>
              <Link to="/matches" className="go-link">
                <span className="dot">
                  <ArrowRight size={16} />
                </span>
                Xem tất cả kèo
              </Link>
            </div>
            <div className="grid grid-3">
              {matches.data.slice(0, 3).map((m) => (
                <Link
                  key={m.id}
                  to="/matches"
                  className="card match-card"
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  <div className="row between">
                    <SportTag sport={m.sport} />
                    <span className="badge orange plain">Trình {m.level}</span>
                  </div>
                  <h3 style={{ margin: '10px 0 2px' }}>
                    {m.type === 'opponent' ? 'Tìm đội đối' : `Cần thêm ${String(m.slots_needed)} người`}
                  </h3>
                  <div className="small muted">
                    {m.venue_name} · {formatDateLabel(m.date, today)} {m.start_hour}h–{m.end_hour}h
                  </div>
                  <div className="price small" style={{ marginTop: 8 }}>
                    {formatMoney(m.price_per_person)}
                    <small>/người</small>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="section-head center">
            <span className="eyebrow">Vì sao chọn SanGo</span>
            <h2>Hơn cả một danh bạ sân</h2>
          </div>
          <div className="why-grid">
            {WHY.map(({ icon: Icon, title: t, text }) => (
              <div key={t} className="why-card">
                <span className="ic">
                  <Icon size={24} strokeWidth={1.6} />
                </span>
                <h3>{t}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="promo-row">
          <div className="promo-img">
            <CourtArt sport="badminton" />
          </div>
          <div className="promo-card">
            <span className="eyebrow">Dành cho chủ sân</span>
            <h2>Bạn có sân? Lấp kín giờ trống.</h2>
            <p>Lịch sân, khách vãng lai, đối soát và website riêng cho cụm sân của bạn.</p>
            <ul>
              <li>
                <BadgeCheck size={17} /> Miễn phí phần mềm quản lý sân
              </li>
              <li>
                <Percent size={17} /> Hoa hồng chỉ từ 5% với gói Doanh nghiệp
              </li>
              <li>
                <Clock3 size={17} /> Khách đặt 24/7, không cần trực điện thoại
              </li>
            </ul>
            <a href={site_urls.owner} className="btn">
              Đăng ký cho thuê sân
            </a>
          </div>
          <div className="promo-img">
            <CourtArt sport="tennis" />
          </div>
        </section>
      </div>
    </>
  );
}

const WHY = [
  {
    icon: CalendarCheck,
    title: 'Giờ trống thật',
    text: 'Lịch cập nhật theo từng đơn đặt và từng khách vãng lai chủ sân nhập. Thấy trống là đặt được.',
  },
  {
    icon: Users,
    title: 'Thiếu người? Ghép kèo',
    text: 'Đăng kèo tìm thêm người hoặc tìm đội đối, chia tiền sân minh bạch ngay trong app.',
  },
  {
    icon: ShieldCheck,
    title: 'Huỷ rõ ràng',
    text: 'Chính sách huỷ và hoàn tiền hiển thị trước khi đặt. Không phí ẩn, không đặt cọc khi trả tại sân.',
  },
];
