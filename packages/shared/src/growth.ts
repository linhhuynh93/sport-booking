/** Các chức năng mở rộng theo giai đoạn (bật/tắt bằng feature toggle) – xem docs/GIAI_DOAN.md */

export type FeatureKey =
  | 'upsell'
  | 'membership'
  | 'affiliate'
  | 'site_themes'
  | 'pwa'
  | 'tournaments'
  | 'coaches'
  | 'corporate'
  | 'domain_verify'
  | 'auto_payouts';

export type FeatureFlags = Record<FeatureKey, boolean>;

export interface FeatureInfo {
  key: FeatureKey;
  phase: 2 | 3;
  group: string;
  name: string;
  description: string;
  /** Chức năng hiện ở đâu khi bật */
  where: string;
  enabled: boolean;
}

// ----- bán thêm khi đặt sân -----
export interface VenueAddon {
  id: number;
  venue_id: number;
  name: string;
  price: number;
  active: boolean;
}
export type AddonInput = Pick<VenueAddon, 'name' | 'price' | 'active'>;
export interface AddonPick {
  addon_id: number;
  qty: number;
}

// ----- hội viên SanGo+ -----
export interface PlusOrder {
  id: number;
  code: string;
  user_id: number;
  months: number;
  amount: number;
  status: 'paid' | 'refunded';
  created_at: string;
}
export interface PlusStatus {
  active: boolean;
  until: string | null;
  price: number;
  days_ahead: number;
  standard_days_ahead: number;
  service_fee: number;
  orders: PlusOrder[];
}

// ----- affiliate dụng cụ -----
export interface AffiliateProduct {
  id: number;
  sport: string | null;
  name: string;
  merchant: string;
  price: number;
  url: string;
  /** % hoa hồng sàn TMĐT trả cho SanGo (ước tính doanh thu) */
  commission_rate: number;
  clicks: number;
  active: boolean;
  created_at: string;
}
export type AffiliateInput = Omit<AffiliateProduct, 'id' | 'clicks' | 'created_at'>;
export type PublicAffiliate = Pick<AffiliateProduct, 'id' | 'name' | 'merchant' | 'price' | 'sport'>;

// ----- giải đấu -----
export type TournamentStatus = 'open' | 'closed' | 'cancelled';
export interface Tournament {
  id: number;
  organization_id: number;
  org_name: string;
  venue_id: number;
  venue_name: string;
  district: string;
  name: string;
  sport: string;
  date: string;
  start_hour: number;
  end_hour: number;
  description: string;
  entry_fee: number;
  max_teams: number;
  prize: string;
  status: TournamentStatus;
  team_count: number;
  /** Người đang xem đã đăng ký đội chưa */
  registered: boolean;
  created_at: string;
}
export type TournamentInput = Pick<
  Tournament,
  | 'venue_id'
  | 'name'
  | 'sport'
  | 'date'
  | 'start_hour'
  | 'end_hour'
  | 'description'
  | 'entry_fee'
  | 'max_teams'
  | 'prize'
> & { status?: TournamentStatus };
export interface TournamentEntry {
  id: number;
  tournament_id: number;
  tournament_name: string;
  user_id: number;
  team_name: string;
  captain_name: string;
  phone: string;
  members: string;
  fee: number;
  commission: number;
  status: 'registered' | 'cancelled';
  created_at: string;
}
export interface TournamentRegisterInput {
  team_name: string;
  phone: string;
  members: string;
}

// ----- huấn luyện viên -----
export type CoachStatus = 'pending' | 'active' | 'suspended';
export interface Coach {
  id: number;
  user_id: number;
  name: string;
  phone: string;
  sport: string;
  district: string;
  bio: string;
  price_per_hour: number;
  experience_years: number;
  status: CoachStatus;
  session_count: number;
  created_at: string;
}
export type CoachInput = Pick<Coach, 'sport' | 'district' | 'bio' | 'price_per_hour' | 'experience_years'>;
export type CoachSessionStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export interface CoachSession {
  id: number;
  coach_id: number;
  coach_name: string;
  coach_phone: string;
  sport: string;
  user_id: number;
  student_name: string;
  student_phone: string;
  date: string;
  start_hour: number;
  hours: number;
  price: number;
  commission: number;
  note: string;
  status: CoachSessionStatus;
  created_at: string;
}
export interface CoachSessionInput {
  date: string;
  start_hour: number;
  hours: number;
  note: string;
}
export interface MyCoaching {
  profile: Coach | null;
  /** Buổi học học viên đặt với mình (khi là HLV) */
  teaching: CoachSession[];
  /** Buổi học mình đã đặt */
  learning: CoachSession[];
}

// ----- gói doanh nghiệp (B2B) -----
export interface CorporateAccount {
  id: number;
  name: string;
  tax_code: string;
  contact_name: string;
  contact_phone: string;
  email: string;
  credit: number;
  status: 'active' | 'suspended';
  member_count: number;
  spent: number;
  created_at: string;
}
export type CorporateInput = Pick<
  CorporateAccount,
  'name' | 'tax_code' | 'contact_name' | 'contact_phone' | 'email' | 'status'
>;
export interface CorporateMember {
  user_id: number;
  name: string;
  phone: string;
}
export interface CorporateTopup {
  id: number;
  account_id: number;
  amount: number;
  fee: number;
  note: string;
  created_at: string;
}
export interface CorporateDetail extends CorporateAccount {
  members: CorporateMember[];
  topups: CorporateTopup[];
}
export interface MyCorporate {
  id: number;
  name: string;
  credit: number;
}

// ----- website riêng -----
export type SiteTheme = 'classic' | 'night' | 'bold' | 'minimal';
export interface DomainCheck {
  verified: boolean;
  record_name: string;
  record_value: string;
  message: string;
}

// ----- đối soát tự động -----
export interface PayoutStatement {
  id: number;
  organization_id: number;
  org_name: string;
  bank_info: string;
  month: string;
  bookings: number;
  gmv: number;
  collected: number;
  commission: number;
  service_fee: number;
  payout: number;
  status: 'pending' | 'paid';
  created_at: string;
  paid_at: string | null;
}

// ----- phân quyền chi tiết -----
/** Quyền trong tổ chức chủ sân */
export type OrgPermission =
  | 'schedule'
  | 'bookings.view'
  | 'bookings.manage'
  | 'bookings.walkin'
  | 'bookings.payment'
  | 'customers'
  | 'stats'
  | 'venues.manage'
  | 'addons'
  | 'vouchers'
  | 'reviews'
  | 'tournaments'
  | 'payouts'
  | 'org.settings'
  | 'members'
  | 'billing';

/** Quyền của quản trị viên phụ (quản trị viên chính có mọi quyền) */
export type AdminPermission =
  | 'dashboard'
  | 'revenue'
  | 'invoices'
  | 'ads'
  | 'affiliate'
  | 'orgs'
  | 'venues'
  | 'users'
  | 'bookings'
  | 'payouts'
  | 'vouchers'
  | 'reviews'
  | 'coaches'
  | 'corporate'
  | 'settings'
  | 'features';

export interface PermissionDef<K extends string = string> {
  key: K;
  label: string;
  group: string;
  description: string;
}

/** Vai trò tuỳ chỉnh trong tổ chức */
export interface OrgCustomRole {
  id: number;
  name: string;
  permissions: OrgPermission[];
  member_count: number;
}
export interface OrgPermissionCatalog {
  permissions: PermissionDef<OrgPermission>[];
  /** Quyền mặc định của vai trò có sẵn */
  presets: Record<'owner' | 'manager' | 'staff', OrgPermission[]>;
  roles: OrgCustomRole[];
}
export interface OrgRoleInput {
  name: string;
  permissions: OrgPermission[];
}
export interface MemberAccessInput {
  /** null = dùng quyền mặc định của vai trò */
  custom_role_id: number | null;
  /** rỗng = mọi cụm sân */
  venue_ids: number[];
}

export interface AdminRole {
  id: number;
  name: string;
  permissions: AdminPermission[];
  admin_count: number;
}
export interface AdminAccount {
  id: number;
  name: string;
  phone: string;
  /** null = quản trị viên chính (toàn quyền) */
  admin_role_id: number | null;
  role_name: string | null;
  status: string;
}
export interface AdminAccessCatalog {
  permissions: PermissionDef<AdminPermission>[];
  roles: AdminRole[];
  admins: AdminAccount[];
}
