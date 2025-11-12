'use client';

import { Box, styled, Typography } from '@mui/material';
import Link from 'next/link';
import { SidebarToggleIcon } from '@/components/ui/icon';
import { DisplayModeToggle } from '@/components/shared';
import { ROUTES } from '@/lib/constants';

interface HeaderProps {
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  showSidebarToggle?: boolean;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  displayMode?: 'full-screen' | 'chat';
  onDisplayModeChange?: (mode: 'full-screen' | 'chat') => void;
  showDisplayModeToggle?: boolean;
}

/**
 * ユーザー名からイニシャルを生成
 */
const getInitials = (name?: string | null): string => {
  if (!name) return 'U';

  const words = name.trim().split(/\s+/);
  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }

  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
};

/**
 * ヘッダーコンポーネント
 */
export const Header = ({
  user,
  showSidebarToggle = false,
  isSidebarOpen = true,
  onToggleSidebar,
  displayMode = 'full-screen',
  onDisplayModeChange,
  showDisplayModeToggle = false,
}: HeaderProps) => {
  const initials = getInitials(user?.name);

  return (
    <HeaderContainer>
      <HeaderLeft>
        {showSidebarToggle && (
          <SidebarToggleButton
            onClick={onToggleSidebar}
            data-testid="sidebar-toggle"
            title={isSidebarOpen ? 'サイドバーを閉じる' : 'サイドバーを開く'}
          >
            <SidebarToggleIcon />
          </SidebarToggleButton>
        )}

        <LogoLink href={ROUTES.NEW}>
          <span>AI Code Reviewer</span>
        </LogoLink>
      </HeaderLeft>

      {/* Display Mode Toggle（中央配置） */}
      {showDisplayModeToggle && onDisplayModeChange && (
        <HeaderCenter>
          <DisplayModeToggle
            displayMode={displayMode}
            onDisplayModeChange={onDisplayModeChange}
          />
        </HeaderCenter>
      )}

      <HeaderRight>
        <UserMenu href={ROUTES.SETTINGS}>
          <UserAvatar>{initials}</UserAvatar>
          <UserName>{user?.name || 'ゲスト'}</UserName>
        </UserMenu>
      </HeaderRight>
    </HeaderContainer>
  );
};

const HeaderContainer = styled(Box)({
  // 固定ヘッダー（スクロールしても上部に表示）
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  width: '100%',
  height: '64px',
  backgroundColor: '#1E293B',
  color: '#F1F5F9',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '0 24px',
  boxShadow:
    '0 4px 6px -1px rgba(59, 130, 246, 0.1), 0 2px 4px -2px rgba(59, 130, 246, 0.1)',
  // z-index階層: Header (1300) > Sidebar (1200)
  zIndex: 1300,
});

const HeaderLeft = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '16px',
});

const HeaderCenter = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: 1,

  // モバイル: 非表示
  [theme.breakpoints.down('md')]: {
    display: 'none',
  },
}));

const SidebarToggleButton = styled('button')({
  width: '40px',
  height: '40px',
  background: 'transparent',
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
  color: 'white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'background-color 150ms cubic-bezier(0.4, 0, 0.2, 1)',

  '&:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },

  '& svg': {
    width: '24px',
    height: '24px',
  },
});

const LogoLink = styled(Link)(({ theme }) => ({
  ...theme.typography.h4, // theme.typographyを使用（20px、fontWeight: 600）
  fontWeight: 700,
  color: '#60A5FA',
  textDecoration: 'none',
  transition: 'opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  display: 'flex', // 垂直中央揃え
  alignItems: 'center', // 垂直中央揃え
  height: '100%', // 親の高さいっぱいに展開
  '&:hover': {
    opacity: 0.8,
  },
}));

const HeaderRight = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '16px',
});

const UserMenu = styled(Link)({
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  cursor: 'pointer',
  padding: '8px 12px',
  borderRadius: '12px',
  transition: 'background-color 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  textDecoration: 'none',
  '&:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
});

const UserAvatar = styled(Box)(({ theme }) => ({
  width: '32px',
  height: '32px',
  borderRadius: '9999px',
  backgroundColor: '#3B82F6',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  ...theme.typography.body2,
  fontWeight: 600,
  color: 'white',
  flexShrink: 0,
}));

const UserName = styled(Typography)(({ theme }) => ({
  ...theme.typography.body1, // theme.typographyを使用（16px）
  fontWeight: 500,
  color: '#F1F5F9',

  // モバイルでは非表示
  [theme.breakpoints.down('sm')]: {
    display: 'none',
  },
}));
