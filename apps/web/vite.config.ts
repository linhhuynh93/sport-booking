import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const root = import.meta.dirname;

/**
 * 3 site chạy & build tách biệt hoàn toàn, chọn bằng --mode:
 *   vite --mode player | owner | admin       (dev: cổng 5173 | 5174 | 5175)
 *   vite build --mode player | owner | admin → dist/<site>/
 */
const SITES = {
  player: { dir: '.', port: 5173 },
  owner: { dir: 'owner', port: 5174 },
  admin: { dir: 'admin', port: 5175 },
} as const;
type Site = keyof typeof SITES;

export default defineConfig(({ mode }) => {
  const site: Site = mode in SITES ? (mode as Site) : 'player';
  const { dir, port } = SITES[site];
  return {
    root: resolve(root, dir),
    publicDir: resolve(root, 'public'),
    envDir: root,
    plugins: [react()],
    resolve: {
      alias: { '@': resolve(root, 'src') },
    },
    server: {
      port,
      strictPort: true,
      host: true, // cho phép truy cập từ ngoài container Docker
      proxy: { '/api': process.env.API_URL ?? 'http://localhost:4000' },
      // mã nguồn mount từ Windows vào Docker không phát sự kiện thay đổi file → dùng polling
      watch: process.env.VITE_USE_POLLING === 'true' ? { usePolling: true, interval: 300 } : undefined,
    },
    build: {
      outDir: resolve(root, 'dist', site),
      emptyOutDir: true,
    },
  };
});
