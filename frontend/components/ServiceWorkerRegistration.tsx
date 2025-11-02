'use client';

import { useEffect } from 'react';

/**
 * Service Worker登録コンポーネント
 * オフラインページ対応のためにService Workerを登録
 */
const ServiceWorkerRegistration = () => {
  useEffect(() => {
    // Service Workerがサポートされているか確認
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    const registerServiceWorker = async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
        });

        // 既にactiveな場合はスキップ
        if (
          registration.active &&
          !registration.installing &&
          !registration.waiting
        ) {
          console.info('[SW] 登録する必要がなかったので登録をスキップしました');
          return;
        }

        console.info('[SW] キャッシュの登録を開始しました');

        // 更新チェック
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;

          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'activated') {
                console.info('[SW] キャッシュの登録が完了しました');
              }
            });
          }
        });
      } catch (error) {
        console.info('[SW] キャッシュの登録に失敗しました:', error);
      }
    };

    // Service Worker登録を実行
    registerServiceWorker();
  }, []);

  return null; // このコンポーネントはUIを持たない
};

export default ServiceWorkerRegistration;
