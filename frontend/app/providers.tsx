'use client';

/**
 * グローバルProviders統合
 * ThemeProvider + SessionProvider を一元管理
 */

import { settingsTheme } from '@/lib/theme/settingsTheme';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { SessionProvider } from 'next-auth/react';
import type { ReactNode } from 'react';

/**
 * アプリケーション全体のProvidersコンポーネント
 * app/layout.tsxで全ページに適用される
 *
 * @param children - 子コンポーネント
 */
export const Providers = ({ children }: { children: ReactNode }) => {
  return (
    <SessionProvider>
      <ThemeProvider theme={settingsTheme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </SessionProvider>
  );
};
