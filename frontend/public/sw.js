/**
 * Service Worker
 * オフライン時のフォールバックページ対応
 */

const CACHE_NAME = 'ai-code-reviewer-offline-v2';
const OFFLINE_URL = '/offline.html';

// Service Workerのインストール時
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing...');

  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);

        // オフラインページをフェッチしてキャッシュ
        const response = await fetch(OFFLINE_URL);

        if (!response.ok) {
          throw new Error(`Failed to fetch ${OFFLINE_URL}: ${response.status}`);
        }

        await cache.put(OFFLINE_URL, response);
        console.log('[Service Worker] Offline page cached successfully');
      } catch (error) {
        console.error('[Service Worker] Failed to cache offline page:', error);
      }
    })()
  );

  // 新しいService Workerをすぐにアクティブ化
  self.skipWaiting();
});

// Service Workerのアクティベーション時
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating...');

  event.waitUntil(
    (async () => {
      // 古いキャッシュを削除
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[Service Worker] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
      console.log('[Service Worker] Old caches deleted');
    })()
  );

  // すぐにクライアントを制御
  self.clients.claim();
});

// Fetchイベント（リクエストのインターセプト）
self.addEventListener('fetch', (event) => {
  // ナビゲーションリクエスト（ページ遷移）のみ処理
  if (event.request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          // まずネットワークから取得を試みる
          const response = await fetch(event.request);
          return response;
        } catch (error) {
          // オフライン時はキャッシュからオフラインページを返す
          console.log(
            '[Service Worker] Fetch failed; returning offline page instead.',
            error
          );
          const cache = await caches.open(CACHE_NAME);
          const cachedResponse = await cache.match(OFFLINE_URL);

          if (cachedResponse) {
            return cachedResponse;
          }

          // キャッシュがない場合は基本的なオフラインメッセージを返す
          return new Response(
            '<!DOCTYPE html><html><body><h1>オフラインです</h1><p>インターネット接続を確認してください。</p></body></html>',
            {
              headers: { 'Content-Type': 'text/html' },
            }
          );
        }
      })()
    );
  }
  // ナビゲーション以外のリクエスト（API、画像など）は通常通り処理
});
