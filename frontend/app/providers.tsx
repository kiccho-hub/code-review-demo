'use client';

/**
 * グローバルProviders統合
 * ThemeProvider + SessionProvider を一元管理
 */

import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { SessionProvider } from 'next-auth/react';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/contexts/ToastContext';
import { settingsTheme } from '@/lib/theme/settingsTheme';

/**
 * アプリケーション全体のProvidersコンポーネント
 * app/layout.tsxで全ページに適用される
 *
 * @param children - 子コンポーネント
 */
export const Providers = ({ children }: { children: ReactNode }) => {
  return (
    <ToastProvider>
      <SessionProvider>
        <ThemeProvider theme={settingsTheme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </SessionProvider>
    </ToastProvider>
  );
};
