'use client';

/**
 * ネットワーク状態監視フック
 * オンライン/オフライン状態を自動検知
 */

import { useEffect, useState } from 'react';

export const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    // 初期値をnavigator.onLineから取得
    setIsOnline(navigator.onLine);

    // オンライン状態変化のイベントリスナー
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // クリーンアップ
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline };
};
