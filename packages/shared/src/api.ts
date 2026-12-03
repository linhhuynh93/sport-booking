/** Kiểu dữ liệu request/response của REST API */
import type {
  BookingSource,
  BookingStatus,
  PaymentMethod,
  RequestStatus,
  Role,
  OrgRole,
  PlanCode,
  VenueStatus,
  VoucherType,
  AdPlacement,
} from './enums.js';
import type {
  BookingView,
  Invoice,
  Court,
  MatchRequestView,
  MatchView,
  MyOrg,
  OrgPublic,
  Organization,
  PublicUser,
  Review,
  SportInfo,
  Venue,
  Voucher,
} from './entities.js';
import type {
  AddonPick,
  AdminPermission,
  FeatureFlags,
  MyCorporate,
  OrgPermission,
  SiteTheme,
  VenueAddon,
} from './growth.js';

export interface ApiError {
  error: string;
}
export interface OkResponse {
  ok: true;
}

// ---------------- chung ----------------
export interface Settings {
  commission_rate: number;
  cancel_min_hours: number;
  full_refund_hours: number;
  max_days_ahead: number;
  platform_name: string;
  /** Phí tiện ích mỗi đơn online (đồng), 0 = tắt */
  service_fee: number;
  /** Tài khoản nhận tiền của sàn (chủ sân chuyển khoản mua gói) */
  platform_bank: string;
  /** % sàn thu trên dịch vụ bán thêm (thuê vợt, nước…) */
  addon_commission_rate: number;
  /** Giá hội viên SanGo+ mỗi tháng */
  plus_price: number;
  /** Hội viên SanGo+ được đặt trước tối đa X ngày */
  plus_days_ahead: number;
  /** % sàn thu trên phí đăng ký giải đấu */
  tournament_commission_rate: number;
  /** % sàn thu trên học phí huấn luyện viên */
  coach_commission_rate: number;
  /** % phí quản lý khi doanh nghiệp nạp tiền */
  corporate_fee_rate: number;
}

export interface NowVN {
  date: string;
  hour: number;
  minute: number;
}

export interface Meta {
  sports: Record<string, SportInfo>;
  districts: string[];
  amenities: string[];
  statuses: Record<BookingStatus, string>;
  today: string;
  now: NowVN;
  settings: Settings;
  /** Tổ chức sở hữu tên miền đang truy cập (website riêng), null nếu là sàn chung */
  site: OrgPublic | null;
  /** Tên miền gốc cho website con: <slug>.<root_domain> */
  root_domain: string;
  /** Chức năng đang bật (feature toggle) */
  features: FeatureFlags;
  /** Địa chỉ 3 site chạy tách biệt */
  site_urls: { player: string; owner: string; admin: string };
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}
export interface MeResponse {
  user: PublicUser;
  unread: number;
  /** Các tổ chức chủ sân mà người dùng là thành viên */
  orgs: MyOrg[];
  /** Tài khoản doanh nghiệp người dùng được dùng để trả tiền sân */
  corporate: MyCorporate | null;
  /** Quyền quản trị: null = toàn quyền (hoặc không phải admin) */
  admin_permissions: AdminPermission[] | null;
}
export interface LoginInput {
  phone: string;
  password: string;
}
export interface RegisterInput extends LoginInput {
  name: string;
  role: 'player' | 'owner';
  email?: string;
}

// ---------------- người chơi ----------------
export interface VenueSearchQuery {
  sport?: string;
  district?: string;
  q?: string;
  lat?: number;
  lng?: number;
  date?: string;
  hour?: number;
  max_price?: number;
  sort?: 'distance' | 'price' | 'rating' | '';
  /** Chỉ tìm trong 1 tổ chức (slug) */
  org?: string;
}

export interface VenueCard {
  id: number;
  name: string;
  address: string;
  district: string;
  city: string;
  lat: number | null;
  lng: number | null;
  amenities: string[];
  open_hour: number;
  close_hour: number;
  sports: string[];
  court_count: number;
  min_price: number;
  rating: number | null;
  review_count: number;
  free_courts: number | null;
  is_favorite: boolean;
  distance: number | null;
  /** Đang chạy gói đẩy top (hiển thị nhãn "Tài trợ") */
  is_featured: boolean;
}

export interface BookedSlot {
  court_id: number;
  start_hour: number;
  end_hour: number;
}

export interface VenueDetail {
  venue: Omit<Venue, 'bank_info'> & {
    owner_name: string | undefined;
    organization: OrgPublic | null;
    rating: number | null;
    review_count: number;
    is_favorite: boolean;
  };
  date: string;
  now: NowVN;
  courts: Court[];
  booked: BookedSlot[];
  reviews: Review[];
  matches: MatchView[];
  vouchers: Pick<Voucher, 'code' | 'description'>[];
  /** Dịch vụ bán thêm của cụm sân (rỗng khi chức năng tắt) */
  addons: VenueAddon[];
}

export interface BookingInput {
  court_id: number;
  date: string;
  start_hour: number;
  end_hour: number;
  repeat_weeks?: number;
  voucher_code?: string;
  customer_name?: string;
  customer_phone?: string;
  payment_method?: PaymentMethod;
  note?: string;
  addons?: AddonPick[];
}

export interface QuoteResponse {
  subtotal: number;
  discount: number;
  voucher_error: string | null;
  sessions: { date: string; subtotal: number; available: boolean }[];
  /** Tiền sân sau giảm giá */
  total: number;
  /** Phí tiện ích cho toàn bộ các buổi */
  service_fee: number;
  /** Dịch vụ bán thêm cho toàn bộ các buổi */
  addons_total: number;
  /** Hội viên SanGo+ được miễn phí tiện ích */
  plus_member: boolean;
  /** Khách phải trả = total + addons_total + service_fee */
  grand_total: number;
}

export interface CreateBookingResponse {
  bookings: { id: number; code: string; date: string; total: number }[];
  status: BookingStatus;
  bank_info: string | null;
}

export interface CancelResponse extends OkResponse {
  refund: number;
  message: string;
}

export interface FavoriteVenue {
  id: number;
  name: string;
  address: string;
  district: string;
  rating: number | null;
  sports: string[];
}

export interface HostedMatch extends MatchView {
  requests: MatchRequestView[];
}
export interface JoinedMatch extends MatchView {
  my_status: RequestStatus;
  request_id: number;
  host_phone: string | null;
}
export interface MyMatches {
  hosted: HostedMatch[];
  joined: JoinedMatch[];
}

export interface CreateMatchInput {
  booking_id: number;
  type: 'players' | 'opponent';
  level: string;
  slots_needed: number;
  price_per_person: number;
  note?: string;
}

// ---------------- chủ sân ----------------
export interface OwnerVenue extends Venue {
  courts: Court[];
  rating: number | null;
  review_count: number;
}

export type VenueInput = Omit<
  Venue,
  'id' | 'organization_id' | 'owner_id' | 'city' | 'status' | 'created_at' | 'auto_confirm' | 'featured_until'
> & {
  auto_confirm: boolean;
};
export type CourtInput = Omit<Court, 'id' | 'venue_id' | 'active'> & { active: boolean };

export interface OwnerStats {
  today: { revenue: number; bookings: number; occupancy: number };
  month: {
    revenue: number;
    bookings: number;
    commission: number;
    net: number;
    no_show: number;
    cancelled: number;
  };
  prev_month: { revenue: number };
  pending: number;
  occupancy30: number;
  days: { date: string; online: number; walkin: number }[];
  by_court: { name: string; sport: string; venue_name: string; revenue: number; bookings: number }[];
  hours: number[];
  sources: { source: BookingSource; n: number; revenue: number }[];
  upcoming: BookingView[];
}

export interface Schedule {
  venue: Venue;
  date: string;
  courts: Court[];
  bookings: BookingView[];
  now: NowVN;
}

export interface WalkinInput {
  court_id: number;
  date: string;
  start_hour: number;
  end_hour: number;
  source: 'walkin' | 'block';
  customer_name: string;
  customer_phone?: string;
  total?: number | null;
  paid?: boolean;
  repeat_weeks?: number;
  note?: string;
}

export interface Customer {
  phone: string;
  name: string;
  user_id: number | null;
  bookings: number;
  spent: number;
  no_show: number;
  cancelled: number;
  last_date: string;
}

export interface Payout {
  month: string;
  bookings: number;
  collected: number;
  gmv: number;
  commission: number;
  /** Phí tiện ích chủ sân thu hộ sàn (khách trả tại sân/chuyển khoản cho chủ sân) – trừ khi đối soát */
  service_fee: number;
  payout: number;
  rate: number;
}

export interface VoucherInput {
  venue_id?: number;
  code: string;
  description: string;
  type: VoucherType;
  value: number;
  max_discount: number;
  min_order: number;
  uses_left: number;
  valid_to: string | null;
}

// ---------------- admin ----------------
export interface AdminStats {
  today: { gmv: number; commission: number; n: number };
  month: { gmv: number; commission: number; n: number };
  days: { date: string; gmv: number; commission: number; bookings: number }[];
  users: Partial<Record<Role, number>>;
  venues: Partial<Record<VenueStatus, number>>;
  top_venues: {
    id: number;
    name: string;
    district: string;
    gmv: number;
    bookings: number;
    commission: number;
  }[];
  by_sport: { sport: string; n: number; gmv: number }[];
  new_users: number;
  cancel_rate: number | null;
}

export interface AdminVenue extends Venue {
  owner_name: string;
  owner_phone: string;
  org_name: string | null;
  org_slug: string | null;
  court_count: number;
  booking_count: number;
  rating: number | null;
  courts: Pick<Court, 'name' | 'sport' | 'price'>[];
}

export interface AdminUser extends PublicUser {
  bookings: number;
  no_show: number;
  venues: number;
}

/** Đối soát theo tổ chức */
export interface AdminPayoutRow {
  id: number;
  name: string;
  phone: string;
  bank_info: string;
  plan: PlanCode;
  bookings: number;
  collected: number;
  gmv: number;
  commission: number;
  service_fee: number;
  payout: number;
}
export interface AdminPayouts {
  month: string;
  rows: AdminPayoutRow[];
}

// ---------------- tổ chức ----------------
/** Trang công khai của 1 tổ chức */
export interface OrgSite {
  org: OrgPublic;
  venues: VenueCard[];
  sports: string[];
  court_count: number;
}

export type OrgInput = Pick<
  Organization,
  | 'name'
  | 'slug'
  | 'tagline'
  | 'description'
  | 'logo_emoji'
  | 'brand_color'
  | 'phone'
  | 'email'
  | 'facebook'
  | 'bank_info'
> & { custom_domain: string; site_theme?: SiteTheme };

export interface OrgDetail extends Organization {
  role: OrgRole;
  /** Quyền thực tế của người dùng trong tổ chức */
  permissions: OrgPermission[];
  /** Tên vai trò hiển thị (vai trò tuỳ chỉnh nếu có) */
  role_name: string;
  /** Cụm sân được phép làm việc (null = tất cả) */
  venue_scope: number[] | null;
  venue_count: number;
  member_count: number;
}

export interface AddMemberInput {
  phone: string;
  role: OrgRole;
}

export interface AdminOrg extends Organization {
  venue_count: number;
  member_count: number;
  owner_name: string | null;
  owner_phone: string | null;
  gmv_month: number;
}

// ---------------- gói dịch vụ & doanh thu sàn ----------------
export interface PlanInfo {
  code: PlanCode;
  name: string;
  /** Giá mỗi tháng */
  price: number;
  /** % hoa hồng đơn online; null = theo cấu hình chung của sàn */
  commission_rate: number | null;
  /** null = không giới hạn */
  max_members: number | null;
  subdomain: boolean;
  custom_domain: boolean;
  /** % giảm giá khi mua gói đẩy top */
  boost_discount: number;
  highlights: string[];
}

export interface BoostPackage {
  code: string;
  name: string;
  days: number;
  price: number;
}

export interface FeaturedVenue {
  venue_id: number;
  name: string;
  featured_until: string | null;
}

export interface BillingOverview {
  /** Gói đang hiệu lực */
  plan: PlanCode;
  plan_expires_at: string | null;
  commission_rate: number;
  member_count: number;
  plans: PlanInfo[];
  boosts: BoostPackage[];
  /** Giảm giá khi trả trước nhiều tháng: số tháng → % */
  prepay_discounts: Record<string, number>;
  venues: FeaturedVenue[];
  invoices: Invoice[];
  platform_bank: string;
}

export type CreateInvoiceInput =
  | { kind: 'plan'; plan: Exclude<PlanCode, 'free'>; months: number }
  | { kind: 'boost'; boost: string; venue_id: number };

export interface RevenueSource {
  key:
    | 'commission'
    | 'service_fee'
    | 'plan'
    | 'boost'
    | 'ads'
    | 'addons'
    | 'membership'
    | 'tournaments'
    | 'coaches'
    | 'corporate';
  label: string;
  amount: number;
}

export interface AdminRevenue {
  month: string;
  total: number;
  sources: RevenueSource[];
  days: { date: string; commission: number; service_fee: number; services: number }[];
  plans: Record<PlanCode, number>;
  pending: Invoice[];
  recent: Invoice[];
}

// ----- banner nhãn hàng -----
export interface Ad {
  id: number;
  advertiser: string;
  title: string;
  body: string;
  cta: string;
  url: string;
  placement: AdPlacement;
  /** chỉ hiện cho người đang tìm môn này; null = mọi môn */
  sport: string | null;
  starts_on: string;
  ends_on: string;
  /** giá trị hợp đồng (đ), ghi nhận doanh thu chia đều theo ngày chạy */
  price: number;
  active: boolean;
  impressions: number;
  clicks: number;
  created_at: string;
}
export type AdInput = Omit<Ad, 'id' | 'impressions' | 'clicks' | 'created_at'>;
/** Banner trả về cho người chơi (không lộ giá, thống kê) */
export type PublicAd = Pick<Ad, 'id' | 'advertiser' | 'title' | 'body' | 'cta'>;
