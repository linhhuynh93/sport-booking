import type { OrgPublic } from '@sango/shared';
import { useEffect } from 'react';
import { useFeature, useMeta } from '@/shared/hooks/useMeta';

/** Tổ chức sở hữu tên miền đang truy cập (website riêng), null nếu là sàn SanGo */
export function useSiteOrg(): OrgPublic | null {
  return useMeta().site;
}

/** Đổi màu chủ đạo + tiêu đề tab theo thương hiệu tổ chức khi chạy trên website riêng */
export function SiteBrand() {
  const site = useSiteOrg();
  const themes = useFeature('site_themes');
  useEffect(() => {
    // giao diện website riêng do chủ sân chọn (classic | night | bold | minimal)
    const theme = site && themes ? site.site_theme : 'classic';
    document.documentElement.dataset.siteTheme = theme;
  }, [site, themes]);
  useEffect(() => {
    if (!site) return;
    const root = document.documentElement.style;
    root.setProperty('--brand', site.brand_color);
    root.setProperty('--brand-600', `color-mix(in srgb, ${site.brand_color} 80%, black)`);
    root.setProperty('--brand-50', `color-mix(in srgb, ${site.brand_color} 10%, white)`);
    document.title = `${site.name} – Đặt sân online`;
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (icon) {
      const letter = site.name.trim().charAt(0).toUpperCase();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${site.brand_color}"/><text x="16" y="22" font-family="sans-serif" font-size="17" font-weight="700" fill="#fff" text-anchor="middle">${letter}</text></svg>`;
      icon.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    }
  }, [site]);
  return null;
}
