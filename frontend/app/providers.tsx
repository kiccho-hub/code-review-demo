'use client';

/**
 * グローバルProviders統合
 * ThemeProvider + SessionProvider を一元管理
 */

import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { SessionProvider } from 'next-auth/react';
import type { ReactNode } from 'react';
import { settingsTheme } from '@/lib/theme/settingsTheme';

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
