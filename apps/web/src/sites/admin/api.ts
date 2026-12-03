import type {
  AdminAccessCatalog,
  AdminPermission,
  AffiliateInput,
  AffiliateProduct,
  Coach,
  CorporateAccount,
  CorporateDetail,
  CorporateInput,
  FeatureInfo,
  FeatureKey,
  PayoutStatement,
  Ad,
  AdInput,
  AdminOrg,
  AdminRevenue,
  Invoice,
  InvoiceStatus,
  PlanCode,
  AdminPayouts,
  AdminStats,
  AdminUser,
  AdminVenue,
  BookingView,
  OkResponse,
  OrgStatus,
  Review,
  Role,
  Settings,
  UserStatus,
  VenueStatus,
  Voucher,
  VoucherInput,
} from '@sango/shared';
import { http } from '@/shared/api/http';

export interface AdminBookingFilter {
  status?: string;
  source?: string;
  q?: string;
}

export const adminApi = {
  stats: () => http.get<AdminStats>('/admin/stats'),
  badges: () => http.get<{ pendingVenues: number; pendingInvoices: number }>('/admin/badges'),
  venues: (status?: VenueStatus) => http.get<AdminVenue[]>('/admin/venues', { status }),
  setVenueStatus: (id: number, status: Exclude<VenueStatus, 'pending'>, reason = '') =>
    http.post<OkResponse>(`/admin/venues/${String(id)}/status`, { status, reason }),
  users: (query: { role?: Role; q?: string }) => http.get<AdminUser[]>('/admin/users', query),
  setUserStatus: (id: number, status: UserStatus, reputation?: number) =>
    http.post<OkResponse>(`/admin/users/${String(id)}/status`, { status, reputation }),
  bookings: (filter: AdminBookingFilter) => http.get<BookingView[]>('/admin/bookings', { ...filter }),
  orgs: () => http.get<AdminOrg[]>('/admin/orgs'),
  setOrgStatus: (id: number, status: OrgStatus, reason = '') =>
    http.post<OkResponse>(`/admin/orgs/${String(id)}/status`, { status, reason }),
  setOrgPlan: (id: number, plan: PlanCode, expiresAt: string | null) =>
    http.put<OkResponse>(`/admin/orgs/${String(id)}/plan`, { plan, expires_at: expiresAt }),
  revenue: (month: string) => http.get<AdminRevenue>('/admin/revenue', { month }),
  invoices: (status?: InvoiceStatus) => http.get<Invoice[]>('/admin/invoices', { status }),
  markInvoicePaid: (id: number) => http.post<OkResponse>(`/admin/invoices/${String(id)}/paid`),
  cancelInvoice: (id: number) => http.post<OkResponse>(`/admin/invoices/${String(id)}/cancel`),
  payouts: (month: string) => http.get<AdminPayouts>('/admin/payouts', { month }),
  vouchers: () => http.get<Voucher[]>('/admin/vouchers'),
  createVoucher: (input: VoucherInput) => http.post<OkResponse>('/admin/vouchers', input),
  toggleVoucher: (id: number, active: boolean) =>
    http.put<OkResponse>(`/admin/vouchers/${String(id)}`, { active }),
  reviews: () => http.get<Review[]>('/admin/reviews'),
  hideReview: (id: number, hidden: boolean) =>
    http.post<OkResponse>(`/admin/reviews/${String(id)}/hide`, { hidden }),
  ads: () => http.get<Ad[]>('/admin/ads'),
  createAd: (input: AdInput) => http.post<{ id: number }>('/admin/ads', input),
  updateAd: (id: number, input: AdInput) => http.put<OkResponse>(`/admin/ads/${String(id)}`, input),
  // ----- bật/tắt chức năng -----
  features: () => http.get<FeatureInfo[]>('/admin/features'),
  setFeatures: (keys: FeatureKey[], enabled: boolean) =>
    http.put<FeatureInfo[]>('/admin/features', { keys, enabled }),
  // ----- phân quyền quản trị -----
  access: () => http.get<AdminAccessCatalog>('/admin/access'),
  createAdminRole: (input: { name: string; permissions: AdminPermission[] }) =>
    http.post<{ id: number }>('/admin/access/roles', input),
  updateAdminRole: (id: number, input: { name: string; permissions: AdminPermission[] }) =>
    http.put<OkResponse>(`/admin/access/roles/${String(id)}`, input),
  deleteAdminRole: (id: number) => http.delete<OkResponse>(`/admin/access/roles/${String(id)}`),
  addAdmin: (phone: string, roleId: number | null) =>
    http.post<OkResponse>('/admin/access/admins', { phone, admin_role_id: roleId }),
  setAdminRole: (id: number, roleId: number | null) =>
    http.put<OkResponse>(`/admin/access/admins/${String(id)}`, { admin_role_id: roleId }),
  revokeAdmin: (id: number) => http.delete<OkResponse>(`/admin/access/admins/${String(id)}`),
  // ----- affiliate -----
  affiliate: () => http.get<AffiliateProduct[]>('/admin/affiliate'),
  createAffiliate: (input: AffiliateInput) => http.post<{ id: number }>('/admin/affiliate', input),
  updateAffiliate: (id: number, input: AffiliateInput) =>
    http.put<OkResponse>(`/admin/affiliate/${String(id)}`, input),
  // ----- doanh nghiệp -----
  corporates: () => http.get<CorporateAccount[]>('/admin/corporate'),
  corporate: (id: number) => http.get<CorporateDetail>(`/admin/corporate/${String(id)}`),
  createCorporate: (input: CorporateInput) => http.post<{ id: number }>('/admin/corporate', input),
  updateCorporate: (id: number, input: CorporateInput) =>
    http.put<OkResponse>(`/admin/corporate/${String(id)}`, input),
  topupCorporate: (id: number, amount: number, note: string) =>
    http.post<OkResponse>(`/admin/corporate/${String(id)}/topups`, { amount, note }),
  addCorporateMember: (id: number, phone: string) =>
    http.post<OkResponse>(`/admin/corporate/${String(id)}/members`, { phone }),
  removeCorporateMember: (id: number, userId: number) =>
    http.delete<OkResponse>(`/admin/corporate/${String(id)}/members/${String(userId)}`),
  // ----- HLV -----
  coaches: () => http.get<Coach[]>('/admin/coaches'),
  setCoachStatus: (id: number, status: 'active' | 'suspended') =>
    http.post<OkResponse>(`/admin/coaches/${String(id)}/status`, { status }),
  // ----- đối soát tự động -----
  statements: (month: string) => http.get<PayoutStatement[]>('/admin/payout-statements', { month }),
  closeStatements: (month: string) =>
    http.post<OkResponse & { created: number }>('/admin/payout-statements/close', { month }),
  markStatementPaid: (id: number) => http.post<OkResponse>(`/admin/payout-statements/${String(id)}/paid`),
  settings: () => http.get<Settings>('/admin/settings'),
  saveSettings: (input: Partial<Settings>) => http.put<Settings>('/admin/settings', input),
};

export const adminKeys = {
  stats: ['admin', 'stats'] as const,
  badges: ['admin', 'badges'] as const,
  venues: (status?: string) => ['admin', 'venues', status] as const,
  venuesAll: ['admin', 'venues'] as const,
  users: (query: object) => ['admin', 'users', query] as const,
  usersAll: ['admin', 'users'] as const,
  bookings: (filter: AdminBookingFilter) => ['admin', 'bookings', filter] as const,
  orgs: ['admin', 'orgs'] as const,
  revenue: (month: string) => ['admin', 'revenue', month] as const,
  revenueAll: ['admin', 'revenue'] as const,
  invoices: (status?: string) => ['admin', 'invoices', status] as const,
  invoicesAll: ['admin', 'invoices'] as const,
  payouts: (month: string) => ['admin', 'payouts', month] as const,
  vouchers: ['admin', 'vouchers'] as const,
  reviews: ['admin', 'reviews'] as const,
  settings: ['admin', 'settings'] as const,
  ads: ['admin', 'ads'] as const,
  features: ['admin', 'features'] as const,
  access: ['admin', 'access'] as const,
  affiliate: ['admin', 'affiliate'] as const,
  corporates: ['admin', 'corporate'] as const,
  corporate: (id: number) => ['admin', 'corporate', id] as const,
  coaches: ['admin', 'coaches'] as const,
  statements: (month: string) => ['admin', 'statements', month] as const,
  statementsAll: ['admin', 'statements'] as const,
};
