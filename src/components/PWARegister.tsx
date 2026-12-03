'use client';

import { useEffect } from 'react';

/**
 * PWA yuklanadigan ilova sifatida o'rnatish uchun kerakli:
 * - manifest.webmanifest + ikonlar (head'da link orqali)
 * - service worker (sw.js) ro'yxatdan o'tkazish (faqat productionda)
 * - o'rnatish promptini (Android/desktop Chrome/Edge) ushlash
 */
export default function PWARegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // In local development, unregister any active service worker & clear old caches so Turbopack chunks never go stale
    const isLocalhost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV !== 'production' || isLocalhost) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
          .catch(() => {});
        if ('caches' in window) {
          caches
            .keys()
            .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
            .catch(() => {});
        }
      } else {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
    }

    // Desktop/Android "Install" prompti — A2HS (Add to Home Screen)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handler = (e: Event) => {
      e.preventDefault();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__pwaInstallPrompt = e;
      window.dispatchEvent(new Event('pwa-install-available'));
    };
    window.addEventListener('beforeinstallprompt', handler);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  return null;
}
