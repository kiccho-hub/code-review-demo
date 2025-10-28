'use client';

/**
 * グローバルProviders統合
 * ThemeProvider + SessionProvider + Emotion Cache を一元管理
 */

import { CacheProvider } from '@emotion/react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { SessionProvider } from 'next-auth/react';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { ToastProvider } from '@/contexts/ToastContext';
import { createEmotionCache } from '@/lib/emotion-cache';
import { settingsTheme } from '@/lib/theme/settingsTheme';

/**
 * アプリケーション全体のProvidersコンポーネント
 * app/layout.tsxで全ページに適用される
 *
 * SSR/CSRでのハイドレーションエラーを防ぐため、
 * Emotionキャッシュを適切に設定している
 *
 * @param children - 子コンポーネント
 */
export const Providers = ({ children }: { children: ReactNode }) => {
  // Emotionキャッシュを初回レンダリング時のみ生成
  const emotionCache = useMemo(() => createEmotionCache(), []);

  return (
    <CacheProvider value={emotionCache}>
      <ToastProvider>
        <SessionProvider>
          <ThemeProvider theme={settingsTheme}>
            <CssBaseline />
            {children}
          </ThemeProvider>
        </SessionProvider>
      </ToastProvider>
    </CacheProvider>
  );
};
