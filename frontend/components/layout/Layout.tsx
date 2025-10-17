'use client';

/**
 * 全体レイアウトコンポーネント
 * Header、メインコンテンツ、Footerを統合
 * Sidebarは各ページで必要に応じて追加
 */

import { Box } from '@mui/material';
import { Header } from './Header';
import { Footer } from './Footer';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header />
      <Box
        component="main"
        sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}
      >
        {children}
      </Box>
      <Footer />
    </Box>
  );
};
