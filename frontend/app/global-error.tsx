'use client';

import { useEffect } from 'react';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * グローバルエラーバウンダリーコンポーネント
 * ルートレイアウトでのエラーをキャッチ
 * Note: global-error.tsxは本番環境でのみ機能し、開発環境では通常のエラー画面が表示されます
 */
const GlobalError = ({ error, reset }: GlobalErrorProps) => {
  useEffect(() => {
    console.error('🔥 [Global Error Boundary] Error caught:', error);
  }, [error]);

  // ホームに戻る関数
  const handleNavigateHome = () => {
    window.location.href = '/new';
  };

  return (
    <html lang="ja">
      <body>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            backgroundColor: '#F8FAFC',
            padding: '24px',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div style={{ textAlign: 'center', maxWidth: '600px' }}>
            <div style={{ fontSize: '64px', marginBottom: '24px' }}>⚠️</div>
            <h1 style={{ fontSize: '32px', marginBottom: '16px' }}>
              重大なエラーが発生しました
            </h1>
            <p style={{ color: '#64748B', marginBottom: '24px' }}>
              申し訳ございません。アプリケーションに重大なエラーが発生しました。
            </p>

            <div
              style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}
            >
              <button
                type="button"
                onClick={reset}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#3B82F6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '16px',
                  cursor: 'pointer',
                  minWidth: '120px',
                }}
              >
                再試行
              </button>
              <button
                type="button"
                onClick={handleNavigateHome}
                style={{
                  padding: '12px 24px',
                  backgroundColor: 'white',
                  color: '#3B82F6',
                  border: '1px solid #3B82F6',
                  borderRadius: '8px',
                  fontSize: '16px',
                  cursor: 'pointer',
                  minWidth: '120px',
                }}
              >
                ホームに戻る
              </button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
};

export default GlobalError;
