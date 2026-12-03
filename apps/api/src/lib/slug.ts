/** "Sân bóng Thành Công" → "san-bong-thanh-cong" */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

/** Tên miền con không được dùng làm slug */
export const RESERVED_SLUGS = new Set([
  'www',
  'api',
  'admin',
  'owner',
  'app',
  'mail',
  'static',
  'sango',
  'o',
]);
