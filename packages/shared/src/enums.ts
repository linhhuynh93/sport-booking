/** Vị trí đặt banner nhãn hàng */
export type AdPlacement = 'home' | 'booking_success';
export type Role = 'player' | 'owner' | 'admin';
export type UserStatus = 'active' | 'locked';
export type VenueStatus = 'pending' | 'active' | 'suspended' | 'rejected';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
export type BookingSource = 'online' | 'walkin' | 'block';
export type PaymentMethod = 'cash' | 'transfer' | 'online' | 'corporate';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded' | 'partial_refund';
export type MatchType = 'players' | 'opponent';
export type MatchStatus = 'open' | 'full' | 'closed';
export type RequestStatus = 'pending' | 'accepted' | 'rejected';
export type VoucherType = 'percent' | 'fixed';
/** Vai trò trong 1 tổ chức chủ sân */
export type OrgRole = 'owner' | 'manager' | 'staff';
export type OrgStatus = 'active' | 'suspended';
/** Gói dịch vụ của tổ chức chủ sân */
export type PlanCode = 'free' | 'pro' | 'business';
export type InvoiceKind = 'plan' | 'boost';
export type InvoiceStatus = 'pending' | 'paid' | 'cancelled';
