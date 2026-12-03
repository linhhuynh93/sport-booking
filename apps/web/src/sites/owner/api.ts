import type {
  AddMemberInput,
  AddonInput,
  DomainCheck,
  MemberAccessInput,
  OrgPermissionCatalog,
  OrgRoleInput,
  PayoutStatement,
  Tournament,
  TournamentEntry,
  TournamentInput,
  VenueAddon,
  BillingOverview,
  CreateInvoiceInput,
  Invoice,
  BookingStatus,
  BookingView,
  CourtInput,
  Customer,
  MyOrg,
  OrgDetail,
  OrgInput,
  OrgMember,
  OrgRole,
  OkResponse,
  OwnerStats,
  OwnerVenue,
  Payout,
  Review,
  Schedule,
  VenueInput,
  Voucher,
  VoucherInput,
  WalkinInput,
} from '@sango/shared';
import { http } from '@/shared/api/http';

export interface OwnerBookingFilter {
  venue_id?: number;
  status?: string;
  source?: string;
  from?: string;
  to?: string;
  q?: string;
}

export const ownerApi = {
  // ----- tổ chức -----
  orgs: () => http.get<MyOrg[]>('/owner/orgs'),
  createOrg: (input: OrgInput) => http.post<{ id: number }>('/owner/orgs', input),
  org: () => http.get<OrgDetail>('/owner/org'),
  updateOrg: (input: OrgInput) => http.put<OkResponse>('/owner/org', input),
  members: () => http.get<OrgMember[]>('/owner/org/members'),
  addMember: (input: AddMemberInput) => http.post<OkResponse>('/owner/org/members', input),
  setMemberRole: (userId: number, role: OrgRole) =>
    http.put<OkResponse>(`/owner/org/members/${String(userId)}`, { role }),
  removeMember: (userId: number) => http.delete<OkResponse>(`/owner/org/members/${String(userId)}`),
  setMemberAccess: (userId: number, input: MemberAccessInput) =>
    http.put<OkResponse>(`/owner/org/members/${String(userId)}/access`, input),

  // ----- phân quyền chi tiết -----
  permissionCatalog: () => http.get<OrgPermissionCatalog>('/owner/org/permissions'),
  createRole: (input: OrgRoleInput) => http.post<{ id: number }>('/owner/org/roles', input),
  updateRole: (id: number, input: OrgRoleInput) =>
    http.put<OkResponse>(`/owner/org/roles/${String(id)}`, input),
  deleteRole: (id: number) => http.delete<OkResponse>(`/owner/org/roles/${String(id)}`),

  // ----- website riêng -----
  domain: () => http.get<DomainCheck>('/owner/org/domain'),
  verifyDomain: () => http.post<DomainCheck>('/owner/org/domain/verify'),

  // ----- dịch vụ bán thêm -----
  addons: (venueId: number) => http.get<VenueAddon[]>(`/owner/venues/${String(venueId)}/addons`),
  createAddon: (venueId: number, input: AddonInput) =>
    http.post<{ id: number }>(`/owner/venues/${String(venueId)}/addons`, input),
  updateAddon: (id: number, input: AddonInput) => http.put<OkResponse>(`/owner/addons/${String(id)}`, input),

  // ----- giải đấu -----
  tournaments: () => http.get<Tournament[]>('/owner/tournaments'),
  createTournament: (input: TournamentInput) => http.post<{ id: number }>('/owner/tournaments', input),
  updateTournament: (id: number, input: TournamentInput) =>
    http.put<OkResponse>(`/owner/tournaments/${String(id)}`, input),
  tournamentEntries: (id: number) => http.get<TournamentEntry[]>(`/owner/tournaments/${String(id)}/entries`),

  // ----- đối soát tự động -----
  payoutStatements: () => http.get<PayoutStatement[]>('/owner/payout-statements'),

  // ----- gói dịch vụ -----
  billing: () => http.get<BillingOverview>('/owner/billing'),
  createInvoice: (input: CreateInvoiceInput) => http.post<Invoice>('/owner/billing/invoices', input),
  cancelInvoice: (id: number) => http.post<OkResponse>(`/owner/billing/invoices/${String(id)}/cancel`),

  // ----- cụm sân -----
  venues: () => http.get<OwnerVenue[]>('/owner/venues'),
  createVenue: (input: VenueInput) => http.post<{ id: number }>('/owner/venues', input),
  updateVenue: (id: number, input: VenueInput) => http.put<OkResponse>(`/owner/venues/${String(id)}`, input),
  createCourt: (venueId: number, input: CourtInput) =>
    http.post<{ id: number }>(`/owner/venues/${String(venueId)}/courts`, input),
  updateCourt: (id: number, input: CourtInput) => http.put<OkResponse>(`/owner/courts/${String(id)}`, input),

  schedule: (venueId: number, date: string) =>
    http.get<Schedule>('/owner/schedule', { venue_id: venueId, date }),
  bookings: (filter: OwnerBookingFilter) => http.get<BookingView[]>('/owner/bookings', { ...filter }),
  createWalkin: (input: WalkinInput) => http.post<OkResponse & { count: number }>('/owner/bookings', input),
  changeStatus: (id: number, status: BookingStatus, reason = '') =>
    http.post<OkResponse>(`/owner/bookings/${String(id)}/status`, { status, reason }),
  markPaid: (id: number) => http.post<OkResponse>(`/owner/bookings/${String(id)}/paid`),

  stats: (venueId?: number) => http.get<OwnerStats>('/owner/stats', { venue_id: venueId }),
  customers: (venueId?: number) => http.get<Customer[]>('/owner/customers', { venue_id: venueId }),
  payouts: (month: string) => http.get<Payout>('/owner/payouts', { month }),
  reviews: () => http.get<Review[]>('/owner/reviews'),
  reply: (id: number, reply: string) =>
    http.post<OkResponse>(`/owner/reviews/${String(id)}/reply`, { reply }),
  vouchers: () => http.get<Voucher[]>('/owner/vouchers'),
  createVoucher: (input: VoucherInput) => http.post<OkResponse>('/owner/vouchers', input),
  toggleVoucher: (id: number, active: boolean) =>
    http.put<OkResponse>(`/owner/vouchers/${String(id)}`, { active }),
};

export const ownerKeys = {
  /** Mọi dữ liệu của tổ chức đang chọn – xoá khi chuyển tổ chức */
  all: ['owner'] as const,
  orgs: ['owner-orgs'] as const,
  org: ['owner', 'org'] as const,
  members: ['owner', 'org', 'members'] as const,
  billing: ['owner', 'billing'] as const,
  venues: ['owner', 'venues'] as const,
  schedule: (venueId: number, date: string) => ['owner', 'schedule', venueId, date] as const,
  bookings: (filter: OwnerBookingFilter) => ['owner', 'bookings', filter] as const,
  stats: (venueId?: number) => ['owner', 'stats', venueId] as const,
  customers: (venueId?: number) => ['owner', 'customers', venueId] as const,
  payouts: (month: string) => ['owner', 'payouts', month] as const,
  reviews: ['owner', 'reviews'] as const,
  vouchers: ['owner', 'vouchers'] as const,
  catalog: ['owner', 'org', 'catalog'] as const,
  domain: ['owner', 'org', 'domain'] as const,
  addons: (venueId: number) => ['owner', 'addons', venueId] as const,
  tournaments: ['owner', 'tournaments'] as const,
  entries: (id: number) => ['owner', 'tournaments', id, 'entries'] as const,
  statements: ['owner', 'statements'] as const,
  /** Làm mới mọi thứ liên quan tới đơn đặt */
  bookingRelated: [
    ['owner', 'schedule'],
    ['owner', 'bookings'],
    ['owner', 'stats'],
  ] as const,
};
