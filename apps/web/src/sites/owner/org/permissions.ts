import type { OrgPermission, OrgRole, PlanCode } from '@sango/shared';

/** Quyền chi tiết trong tổ chức – server trả về trong OrgDetail.permissions (docs/PHAN_QUYEN.md) */
export type Permission = OrgPermission;

export const ROLE_LABEL: Record<OrgRole, string> = { owner: 'Chủ', manager: 'Quản lý', staff: 'Nhân viên' };
export const ROLE_HINT: Record<OrgRole, string> = {
  owner: 'Toàn quyền: cài đặt tổ chức, website, thành viên, đối soát',
  manager: 'Quản lý sân, giá, voucher, đánh giá, xem doanh thu',
  staff: 'Trực quầy: lịch sân, nhận khách, xác nhận đơn, thu tiền',
  // vai trò tuỳ chỉnh: quyền do chủ chọn ở mục Thành viên → Vai trò
};

export const PLAN_LABEL: Record<PlanCode, string> = {
  free: 'Miễn phí',
  pro: 'Pro',
  business: 'Doanh nghiệp',
};
