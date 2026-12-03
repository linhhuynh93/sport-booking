import type { AddMemberInput, DomainCheck, OrgDetail, OrgInput, OrgRole, Organization } from '@sango/shared';
import { transaction } from '../../db/connection.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { RESERVED_SLUGS, SLUG_PATTERN } from '../../lib/slug.js';
import { optional, phoneSchema, textSchema, z } from '../../lib/validation.js';
import { notificationsService } from '../notifications/notifications.service.js';
import { usersRepository, type UserRow } from '../users/users.repository.js';
import { venuesRepository } from '../venues/venues.repository.js';
import { PLANS, effectivePlan } from '../billing/billing.catalog.js';
import { organizationsRepository } from './organizations.repository.js';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import { isEnabled } from '../features/features.js';
import type { OrgContext } from '../owner/org-context.js';

export const ORG_ROLES = ['owner', 'manager', 'staff'] as const;
export const SITE_THEMES = ['classic', 'night', 'bold', 'minimal'] as const;
export const ORG_ROLE_LABEL: Record<OrgRole, string> = {
  owner: 'Chủ',
  manager: 'Quản lý',
  staff: 'Nhân viên',
};

export const orgInputSchema = z.object({
  name: z.string().trim().min(2, 'Tên tổ chức quá ngắn').max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(SLUG_PATTERN, 'Địa chỉ web 3–40 ký tự: chữ thường không dấu, số, dấu gạch ngang')
    .refine((s) => !RESERVED_SLUGS.has(s), 'Địa chỉ web này đã được hệ thống giữ lại'),
  tagline: textSchema(120),
  description: textSchema(2000),
  logo_emoji: z.string().trim().min(1).max(8).default('🏟️'),
  brand_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Màu thương hiệu dạng #RRGGBB')
    .default('#0f9d58'),
  phone: z.union([phoneSchema, z.literal('')]).default(''),
  email: z.union([z.email('Email không hợp lệ'), z.literal('')]).default(''),
  facebook: textSchema(120),
  bank_info: textSchema(200),
  custom_domain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^$|^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/, 'Tên miền không hợp lệ, VD: datsan.tencuaban.vn')
    .default(''),
  site_theme: z.enum(SITE_THEMES).optional(),
});

export const addMemberSchema = z.object({ phone: phoneSchema, role: z.enum(ORG_ROLES) });
export const roleSchema = z.object({ role: z.enum(ORG_ROLES) });
export const orgStatusSchema = z.object({
  status: z.enum(['active', 'suspended']),
  reason: optional(textSchema(200)),
});

async function assertUnique(input: OrgInput, exceptId = 0): Promise<void> {
  if (await organizationsRepository.slugTaken(input.slug, exceptId))
    badRequest('Địa chỉ web đã có tổ chức khác dùng');
  if (input.custom_domain && (await organizationsRepository.domainTaken(input.custom_domain, exceptId))) {
    badRequest('Tên miền đã được tổ chức khác đăng ký');
  }
}

export const organizationsService = {
  async detail(ctx: OrgContext): Promise<OrgDetail> {
    const { org, role } = ctx;
    return {
      ...org,
      plan: effectivePlan(org),
      role,
      role_name: ctx.roleName,
      permissions: [...ctx.permissions],
      venue_scope: ctx.venueScope,
      ...(await organizationsRepository.counts(org.id)),
    };
  },

  /** Người tạo trở thành chủ (owner) của tổ chức */
  async create(user: UserRow, input: OrgInput): Promise<number> {
    await assertUnique(input);
    return await transaction(async () => {
      const id = await organizationsRepository.create(input);
      await organizationsRepository.addMember(id, user.id, 'owner');
      return id;
    });
  },

  async update(org: Organization, input: OrgInput): Promise<void> {
    await assertUnique(input, org.id);
    const domainChanged = (input.custom_domain || null) !== org.custom_domain;
    if (input.custom_domain && domainChanged && !PLANS[effectivePlan(org)].custom_domain) {
      badRequest('Tên miền riêng chỉ có ở gói Doanh nghiệp. Nâng cấp tại mục Gói dịch vụ.');
    }
    await organizationsRepository.update(org.id, input);
    if (input.site_theme && isEnabled('site_themes'))
      await organizationsRepository.setSiteTheme(org.id, input.site_theme);
    if (domainChanged) {
      await organizationsRepository.resetDomainToken(
        org.id,
        input.custom_domain ? crypto.randomBytes(12).toString('hex') : null,
      );
    }
  },

  /** Kiểm tra bản ghi TXT _sango-verify.<tên miền> = sango-verify=<mã> */
  async verifyDomain(org: Organization): Promise<DomainCheck> {
    const check = domainRecord(org);
    if (!org.custom_domain || !org.domain_token) badRequest('Tổ chức chưa khai báo tên miền riêng');
    if (org.domain_verified_at) return { ...check, verified: true, message: 'Tên miền đã được xác minh' };
    let records: string[][];
    try {
      records = await dns.resolveTxt(check.record_name);
    } catch {
      return {
        ...check,
        message: `Chưa tìm thấy bản ghi TXT ${check.record_name}. DNS có thể mất vài phút để cập nhật.`,
      };
    }
    const found = records.some((parts) => parts.join('') === check.record_value);
    if (!found)
      return { ...check, message: 'Có bản ghi TXT nhưng giá trị chưa đúng, hãy sao chép lại chính xác.' };
    await organizationsRepository.markDomainVerified(org.id);
    return { ...check, verified: true, message: 'Xác minh thành công! Website đã chạy trên tên miền riêng.' };
  },

  async addMember(org: Organization, input: AddMemberInput): Promise<void> {
    const user = await usersRepository.findByPhone(input.phone);
    if (!user) badRequest('Số điện thoại chưa có tài khoản SanGo. Hãy nhờ người đó đăng ký trước.');
    if (await organizationsRepository.roleOf(org.id, user.id)) badRequest('Người này đã là thành viên');
    const plan = PLANS[effectivePlan(org)];
    if (
      plan.max_members !== null &&
      (await organizationsRepository.counts(org.id)).member_count >= plan.max_members
    ) {
      badRequest(
        `Gói ${plan.name} cho tối đa ${String(plan.max_members)} thành viên. Nâng cấp tại mục Gói dịch vụ để thêm người.`,
      );
    }
    await organizationsRepository.addMember(org.id, user.id, input.role);
    await notificationsService.notify(
      user.id,
      `👋 Bạn được thêm vào ${org.name}`,
      `Vai trò: ${ORG_ROLE_LABEL[input.role]}. Mở trang Chủ sân để bắt đầu làm việc.`,
      '/owner',
    );
  },

  async changeRole(org: Organization, userId: number, role: OrgRole): Promise<void> {
    const current = await organizationsRepository.roleOf(org.id, userId);
    if (!current) notFound('Không tìm thấy thành viên');
    if (current === 'owner' && role !== 'owner') await assertNotLastOwner(org.id);
    await organizationsRepository.setRole(org.id, userId, role);
  },

  async removeMember(org: Organization, userId: number): Promise<void> {
    const current = await organizationsRepository.roleOf(org.id, userId);
    if (!current) notFound('Không tìm thấy thành viên');
    if (current === 'owner') await assertNotLastOwner(org.id);
    await organizationsRepository.removeMember(org.id, userId);
  },

  /** Gửi thông báo về 1 cụm sân tới các thành viên tổ chức có vai trò phù hợp */
  async notifyVenueTeam(
    venueId: number,
    roles: readonly OrgRole[],
    message: { title: string; body: string; link: string },
  ): Promise<void> {
    const orgId = (await venuesRepository.findById(venueId))?.organization_id;
    if (orgId == null) return;
    for (const userId of await organizationsRepository.memberIds(orgId, roles)) {
      await notificationsService.notify(userId, message.title, message.body, message.link);
    }
  },
};

async function assertNotLastOwner(orgId: number): Promise<void> {
  if ((await organizationsRepository.countRole(orgId, 'owner')) <= 1) {
    badRequest('Tổ chức cần ít nhất 1 chủ. Hãy chuyển quyền chủ cho người khác trước.');
  }
}

/** Ai nhận thông báo cho từng loại sự kiện */
export const NOTIFY = {
  bookings: ['owner', 'manager', 'staff'],
  reviews: ['owner', 'manager'],
  venueStatus: ['owner', 'manager'],
} as const satisfies Record<string, readonly OrgRole[]>;

/** Bản ghi TXT chủ sân cần thêm để xác minh tên miền riêng */
export function domainRecord(
  org: Pick<Organization, 'custom_domain' | 'domain_token' | 'domain_verified_at'>,
): DomainCheck {
  return {
    verified: !!org.domain_verified_at,
    record_name: `_sango-verify.${org.custom_domain ?? ''}`,
    record_value: `sango-verify=${org.domain_token ?? ''}`,
    message: '',
  };
}
