'use client';

import { useEffect, useState } from 'react';

/**
 * ネットワーク状態を監視するフック
 *
 * @returns {boolean} isOnline - オンライン状態（true: オンライン、false: オフライン）
 */
export const useNetworkState = (): boolean => {
  // サーバーサイドレンダリング時のデフォルトはオンライン
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    // クライアントサイドでのみ実行
    if (typeof window === 'undefined') {
      return;
    }

    // 初期状態を設定
    setIsOnline(navigator.onLine);

    // オンラインイベントハンドラ
    const handleOnline = () => {
      setIsOnline(true);
    };

    // オフラインイベントハンドラ
    const handleOffline = () => {
      setIsOnline(false);
    };

    // イベントリスナーを登録
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // クリーンアップ関数
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
};
