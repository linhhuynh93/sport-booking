/** Ứng dụng di động dạng PWA: đăng ký service worker + nút "Cài ứng dụng" (khi chức năng được bật) */
import { Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFeature } from '@/shared/hooks/useMeta';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    for (const fn of listeners) fn();
  });
}

export function PwaSupport() {
  const enabled = useFeature('pwa');
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (enabled) {
      if (!link) {
        link = document.createElement('link');
        link.rel = 'manifest';
        link.href = '/manifest.webmanifest';
        document.head.appendChild(link);
      }
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    } else {
      link?.remove();
      // tắt chức năng → gỡ service worker đã cài trước đó
      void navigator.serviceWorker.getRegistrations().then((list) => {
        for (const r of list) void r.unregister();
      });
    }
  }, [enabled]);
  return null;
}

export function InstallAppButton() {
  const enabled = useFeature('pwa');
  const [available, setAvailable] = useState(deferred !== null);
  useEffect(() => {
    const update = (): void => {
      setAvailable(deferred !== null);
    };
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);
  if (!enabled) return null;
  const standalone = window.matchMedia('(display-mode: standalone)').matches;
  if (standalone) return null;
  return (
    <a
      href="#cai-app"
      className="icon-text"
      onClick={(e) => {
        e.preventDefault();
        if (deferred) {
          void deferred.prompt();
          deferred = null;
          setAvailable(false);
          return;
        }
        window.alert(
          'Cài SanGo lên điện thoại:\n• Android (Chrome): menu ⋮ → "Thêm vào màn hình chính"\n• iPhone (Safari): nút Chia sẻ → "Thêm vào MH chính"',
        );
      }}
    >
      <Smartphone size={15} /> {available ? 'Cài ứng dụng' : 'Cài lên điện thoại'}
    </a>
  );
}
