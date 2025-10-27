'use client';

/**
 * Monaco Editorエラーハンドラー
 * オフライン時のCDNエラーを静かに処理し、基本機能を維持
 */

import { useEffect } from 'react';

export const MonacoErrorHandler = () => {
  useEffect(() => {
    // Monaco Editorのスクリプト読み込みエラーを捕捉
    const handleError = (event: ErrorEvent) => {
      const errorMessage = event.message || '';
      const errorSource = event.filename || '';

      // Monaco Editor関連のCDNエラーを無視
      if (
        errorMessage.includes('Monaco') ||
        errorSource.includes('cdn.jsdelivr.net') ||
        errorSource.includes('unpkg.com') ||
        errorMessage.includes('worker') ||
        errorMessage.includes('vs/editor')
      ) {
        // デバッグ用：どのエラーが無視されているか確認
        console.log('🔍 [MonacoErrorHandler] Suppressed error:', {
          message: errorMessage,
          source: errorSource,
        });

        // エラーを静かに処理（コンソールに表示しない）
        event.preventDefault();
        event.stopPropagation();
        return true;
      }

      return false;
    };

    // グローバルエラーリスナーを登録
    window.addEventListener('error', handleError, true);

    return () => {
      window.removeEventListener('error', handleError, true);
    };
  }, []);

  return null; // UIは表示しない
};
