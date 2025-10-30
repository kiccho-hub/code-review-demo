'use client';

import { Box, styled, Typography } from '@mui/material';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ROUTES } from '@/lib/constants';

const LogoIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
    <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" />
  </svg>
);

const RectangleWithChevronIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M9 3v18" />
  </svg>
);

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
  // 画像読み込みエラー時にイニシャルを表示するためのステート
  const [imageError, setImageError] = useState(false);

  return (
    <HeaderContainer>
      <HeaderLeft>
        {showSidebarToggle && (
          <SidebarToggleButton
            onClick={onToggleSidebar}
            data-testid="sidebar-toggle"
            title={isSidebarOpen ? 'サイドバーを閉じる' : 'サイドバーを開く'}
          >
            <RectangleWithChevronIcon />
          </SidebarToggleButton>
        )}

        <LogoLink href={ROUTES.NEW}>
          <LogoIcon />
          <span>AI Code Reviewer</span>
        </LogoLink>
      </HeaderLeft>

      {/* Display Mode Toggle（中央配置） */}
      {showDisplayModeToggle && (
        <HeaderCenter>
          <DisplayModeToggle>
            <DisplayModeButton
              className={displayMode === 'full-screen' ? 'active' : ''}
              onClick={() => onDisplayModeChange?.('full-screen')}
            >
              フルスクリーン
            </DisplayModeButton>
            <DisplayModeButton
              className={displayMode === 'chat' ? 'active' : ''}
              onClick={() => onDisplayModeChange?.('chat')}
            >
              Chatモード
            </DisplayModeButton>
          </DisplayModeToggle>
        </HeaderCenter>
      )}

      <HeaderRight>
        <UserMenu href={ROUTES.SETTINGS}>
          <UserAvatar>
            {user?.image && !imageError ? (
              <Image
                src={user.image}
                alt={user.name || 'User'}
                width={36}
                height={36}
                style={{ borderRadius: '50%', objectFit: 'cover' }}
                onError={() => setImageError(true)}
                onLoad={() => setImageError(false)}
              />
            ) : (
              initials
            )}
          </UserAvatar>
          <UserName>{user?.name || 'ゲスト'}</UserName>
        </UserMenu>
      </HeaderRight>
    </HeaderContainer>
  );
};

const HeaderContainer = styled(Box)(({ theme }) => ({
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
}));

const HeaderLeft = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '16px',
});

const HeaderCenter = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: 1,
});

const DisplayModeToggle = styled(Box)(({ theme }) => ({
  display: 'flex',
  backgroundColor: 'rgba(255, 255, 255, 0.1)',
  borderRadius: theme.shape.borderRadius,
  padding: '2px',
}));

const DisplayModeButton = styled('button')(({ theme }) => ({
  padding: '6px 12px',
  background: 'transparent',
  border: 'none',
  color: 'rgba(255, 255, 255, 0.7)',
  cursor: 'pointer',
  borderRadius: '6px',
  fontSize: '0.875rem',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  whiteSpace: 'nowrap',

  '&.active': {
    background: theme.palette.primary.main,
    color: 'white',
  },

  '&:hover:not(.active)': {
    background: 'rgba(255, 255, 255, 0.15)',
  },
}));

const SidebarToggleButton = styled('button')(({ theme }) => ({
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
}));

const LogoLink = styled(Link)(({ theme }) => ({
  ...theme.typography.h4, // theme.typographyを使用（20px、fontWeight: 600）
  fontWeight: 700,
  color: '#60A5FA',
  textDecoration: 'none',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  transition: 'opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)',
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
  ...theme.typography.body2, // theme.typographyを使用（14px）
  fontWeight: 600,
  color: 'white',
  overflow: 'hidden',
}));

// AvatarImage コンポーネントは削除（next/imageのImageコンポーネントを直接使用）

const UserName = styled(Typography)(({ theme }) => ({
  ...theme.typography.body1, // theme.typographyを使用（16px）
  fontWeight: 500,
  color: '#F1F5F9',

  // モバイルでは非表示
  [theme.breakpoints.down('sm')]: {
    display: 'none',
  },
}));
