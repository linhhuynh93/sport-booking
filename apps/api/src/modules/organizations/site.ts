/** Nhận diện website riêng của tổ chức theo tên miền (white-label) */
import type { OrgPublic } from '@sango/shared';
import type { Request } from 'express';
import { env } from '../../config/env.js';
import { PLANS, effectivePlan } from '../billing/billing.catalog.js';
import { organizationsRepository } from './organizations.repository.js';
import { isEnabled } from '../features/features.js';

/**
 * Thứ tự: tên miền riêng (custom_domain) → tên miền con <slug>.<ROOT_DOMAIN>.
 * Trả null khi truy cập sàn chung.
 */
export async function resolveSite(req: Request): Promise<OrgPublic | null> {
  const host = req.hostname.toLowerCase();
  if (!host || host === env.rootDomain || host === `www.${env.rootDomain}`) return null;

  const byDomain = await organizationsRepository.findPublicByDomain(host);
  if (byDomain) {
    // khi bật xác minh tên miền: chỉ chạy sau khi chủ sân xác minh bản ghi TXT
    const org = await organizationsRepository.findById(byDomain.id);
    if (isEnabled('domain_verify') && !org?.domain_verified_at) return null;
    return await allowed(byDomain, 'custom_domain');
  }

  const suffix = `.${env.rootDomain}`;
  if (host.endsWith(suffix)) {
    const slug = host.slice(0, -suffix.length);
    const bySlug =
      slug && !slug.includes('.') ? await organizationsRepository.findPublicBySlug(slug) : undefined;
    if (bySlug) return await allowed(bySlug, 'subdomain');
  }
  return null;
}

/** Website con / tên miền riêng chỉ chạy khi gói dịch vụ còn hiệu lực */
async function allowed(site: OrgPublic, feature: 'subdomain' | 'custom_domain'): Promise<OrgPublic | null> {
  const org = await organizationsRepository.findById(site.id);
  return org && PLANS[effectivePlan(org)][feature] ? site : null;
}
