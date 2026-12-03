import { lazy, type ComponentType } from 'react';

const RELOAD_KEY = 'sango:chunk-reload';

/**
 * Tải trang theo nhu cầu (tách file JS riêng cho từng trang) với named export:
 *   const VenuePage = lazyPage(() => import('./pages/VenuePage'), 'VenuePage');
 * Cần <Suspense> ở layout bao quanh <Outlet />.
 * Nếu file JS của trang không còn (vừa triển khai bản mới) → tải lại trang 1 lần để lấy bản mới.
 */
export function lazyPage<M extends Record<string, unknown>>(
  load: () => Promise<M>,
  name: keyof M & string,
): ComponentType {
  return lazy(async () => {
    try {
      const page = (await load())[name] as ComponentType;
      sessionStorage.removeItem(RELOAD_KEY);
      return { default: page };
    } catch (error) {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, '1');
        window.location.reload();
        // giữ Suspense ở trạng thái chờ trong lúc trang tải lại
        return new Promise<never>(() => undefined);
      }
      throw error;
    }
  });
}
