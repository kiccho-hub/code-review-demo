'use client';

/**
 * 全体レイアウトコンポーネント
 * Header、メインコンテンツを統合
 * Sidebarは各ページで必要に応じて追加
 */

import { Box, styled } from '@mui/material';
import { useSession } from 'next-auth/react';
import { Header } from './Header';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const { data: session } = useSession();

  return (
    <LayoutContainer>
      <Header user={session?.user} />
      <MainContent>{children}</MainContent>
    </LayoutContainer>
  );
};

const LayoutContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
});

const MainContent = styled('main')({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
});
