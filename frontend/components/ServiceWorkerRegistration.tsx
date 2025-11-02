"use client";

import { useEffect } from "react";

/**
 * Service Worker登録コンポーネント
 * オフラインページ対応のためにService Workerを登録
 */
const ServiceWorkerRegistration = () => {
  useEffect(() => {
    // Service Workerがサポートされているか確認
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const registerServiceWorker = async () => {
      try {
        console.log("[SW] Starting Service Worker registration...");

        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });

        console.log("[SW] Service Worker registered successfully:");

        // 登録直後の状態を確認
        if (registration.active) {
          checkCache();
        }

        // 更新チェック
        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          console.log("[SW] Update found, new worker installing...");

          if (newWorker) {
            newWorker.addEventListener("statechange", () => {
              console.log("[SW] New worker state:", newWorker.state);

              if (newWorker.state === "installed") {
                // キャッシュの確認
                checkCache();
              }

              if (newWorker.state === "activated") {
                console.log("[SW] New Service Worker activated");
              }
            });
          }
        });
      } catch (error) {
        console.error("[SW] Service Worker registration failed:", error);
      }
    };

    const checkCache = async () => {
      try {
        const cacheNames = await caches.keys();

        if (cacheNames.length > 0) {
          const cache = await caches.open(cacheNames[0]);
          const cachedRequests = await cache.keys();
        } else {
          console.log("[SW] No caches found yet");
        }
      } catch (error) {
        console.error("[SW] Failed to check cache:", error);
      }
    };

    // Service Worker登録を実行
    registerServiceWorker();
  }, []);

  return null; // このコンポーネントはUIを持たない
};

export default ServiceWorkerRegistration;
