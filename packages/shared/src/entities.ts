import type {
  BookingSource,
  BookingStatus,
  MatchStatus,
  MatchType,
  OrgRole,
  OrgStatus,
  PlanCode,
  InvoiceKind,
  InvoiceStatus,
  PaymentMethod,
  PaymentStatus,
  RequestStatus,
  Role,
  UserStatus,
  VenueStatus,
  VoucherType,
} from './enums.js';
import type { SiteTheme } from './growth.js';

export interface SportInfo {
  name: string;
  short: string;
  icon: string;
  defaultPrice: number;
}

export interface PublicUser {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  role: Role;
  status: UserStatus;
  reputation: number;
  /** Hội viên SanGo+ đến ngày (null = chưa là hội viên) */
  plus_until: string | null;
  /** Vai trò quản trị viên phụ (null = quản trị viên chính hoặc không phải admin) */
  admin_role_id: number | null;
  created_at: string;
}

/** Tổ chức chủ sân: sở hữu nhiều cụm sân, có thành viên và website riêng */
export interface Organization {
  id: number;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  logo_emoji: string;
  brand_color: string;
  phone: string;
  email: string;
  facebook: string;
  bank_info: string;
  custom_domain: string | null;
  status: OrgStatus;
  /** Gói đã mua; gói thực tế = free nếu đã hết hạn */
  plan: PlanCode;
  plan_expires_at: string | null;
  /** Mã xác minh tên miền riêng (bản ghi TXT) */
  domain_token: string | null;
  domain_verified_at: string | null;
  site_theme: SiteTheme;
  created_at: string;
}

/** Thông tin tổ chức hiển thị công khai (website riêng) */
export type OrgPublic = Pick<
  Organization,
  | 'id'
  | 'name'
  | 'slug'
  | 'tagline'
  | 'description'
  | 'logo_emoji'
  | 'brand_color'
  | 'phone'
  | 'email'
  | 'facebook'
  | 'site_theme'
>;

/** Tổ chức mà người dùng là thành viên */
export interface MyOrg {
  id: number;
  name: string;
  slug: string;
  logo_emoji: string;
  brand_color: string;
  status: OrgStatus;
  role: OrgRole;
}

export interface OrgMember {
  user_id: number;
  name: string;
  phone: string;
  role: OrgRole;
  /** Vai trò tuỳ chỉnh (null = quyền mặc định của role) */
  custom_role_id: number | null;
  custom_role_name: string | null;
  /** Cụm sân được phân công (rỗng = tất cả) */
  venue_ids: number[];
  created_at: string;
}

export interface Venue {
  id: number;
  organization_id: number;
  owner_id: number;
  name: string;
  address: string;
  district: string;
  city: string;
  lat: number | null;
  lng: number | null;
  description: string;
  amenities: string[];
  open_hour: number;
  close_hour: number;
  peak_start: number;
  peak_end: number;
  phone: string;
  bank_info: string;
  auto_confirm: number;
  status: VenueStatus;
  /** Hết hạn gói đẩy top (YYYY-MM-DD), null nếu chưa mua */
  featured_until: string | null;
  created_at: string;
}

export interface Court {
  id: number;
  venue_id: number;
  name: string;
  sport: string;
  surface: string;
  price: number;
  peak_price: number;
  weekend_price: number;
  active: number;
}

export interface Booking {
  id: number;
  code: string;
  court_id: number;
  venue_id: number;
  user_id: number | null;
  customer_name: string;
  customer_phone: string;
  date: string;
  start_hour: number;
  end_hour: number;
  subtotal: number;
  discount: number;
  total: number;
  commission: number;
  /** Phí tiện ích người chơi trả thêm cho sàn (ngoài tiền sân) */
  service_fee: number;
  status: BookingStatus;
  source: BookingSource;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  refund_amount: number;
  recurring_group: string | null;
  voucher_code: string | null;
  /** Dịch vụ bán thêm (thuê vợt, nước…) */
  addons_total: number;
  addons_summary: string;
  /** Phần hoa hồng sàn trên dịch vụ bán thêm (đã gồm trong commission) */
  addon_commission: number;
  /** Trả bằng tài khoản doanh nghiệp */
  corporate_id: number | null;
  note: string;
  created_at: string;
  updated_at: string;
}

/** Đơn kèm thông tin sân để hiển thị */
export interface BookingView extends Booking {
  court_name: string;
  sport: string;
  venue_name: string;
  address: string;
  district: string;
  review_id: number | null;
  match_id: number | null;
}

export interface Voucher {
  id: number;
  venue_id: number | null;
  venue_name?: string | null;
  code: string;
  description: string;
  type: VoucherType;
  value: number;
  max_discount: number;
  min_order: number;
  uses_left: number;
  valid_to: string | null;
  active: number;
}

export interface Review {
  id: number;
  venue_id: number;
  user_id: number;
  booking_id: number;
  rating: number;
  comment: string;
  reply: string | null;
  hidden: number;
  created_at: string;
  user_name: string;
  venue_name?: string;
}

export interface Notification {
  id: number;
  user_id: number;
  title: string;
  body: string;
  link: string;
  read: number;
  created_at: string;
}

export interface MatchView {
  id: number;
  booking_id: number;
  host_id: number;
  type: MatchType;
  level: string;
  slots_needed: number;
  price_per_person: number;
  note: string;
  status: MatchStatus;
  created_at: string;
  date: string;
  start_hour: number;
  end_hour: number;
  court_total: number;
  sport: string;
  court_name: string;
  venue_id: number;
  venue_name: string;
  district: string;
  address: string;
  host_name: string;
  accepted: number;
  my_request?: RequestStatus | null;
  is_host?: boolean;
}

export interface MatchRequestView {
  id: number;
  match_id: number;
  user_id: number;
  message: string;
  status: RequestStatus;
  created_at: string;
  name: string;
  phone: string;
  reputation: number;
}

/** Hoá đơn dịch vụ sàn bán cho tổ chức (gói thuê bao, đẩy top) */
export interface Invoice {
  id: number;
  code: string;
  organization_id: number;
  org_name: string;
  kind: InvoiceKind;
  /** Mã gói (pro/business) hoặc mã gói đẩy top */
  item: string;
  description: string;
  venue_id: number | null;
  /** Số ngày hiệu lực được cộng khi thanh toán */
  days: number;
  amount: number;
  status: InvoiceStatus;
  created_at: string;
  paid_at: string | null;
}
