'use client';

import { useEffect } from 'react';

/**
 * Service Worker登録コンポーネント
 * オフラインページ対応のためにService Workerを登録
 */
const ServiceWorkerRegistration = () => {
  useEffect(() => {
    // Service Workerがサポートされているか確認
    if ('serviceWorker' in navigator) {
      // ページロード後にService Workerを登録
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((registration) => {
            console.log('[SW] Service Worker registered:', registration);

            // 更新チェック
            registration.addEventListener('updatefound', () => {
              const newWorker = registration.installing;
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  if (
                    newWorker.state === 'installed' &&
                    navigator.serviceWorker.controller
                  ) {
                    console.log('[SW] New Service Worker available');
                  }
                });
              }
            });
          })
          .catch((error) => {
            console.error('[SW] Service Worker registration failed:', error);
          });
      });
    } else {
      console.log('[SW] Service Workers are not supported');
    }
  }, []);

  return null; // このコンポーネントはUIを持たない
};

export default ServiceWorkerRegistration;
