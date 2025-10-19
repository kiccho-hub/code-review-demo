'use client';

/**
 * Headerコンポーネント
 * アプリケーション全体のヘッダー（ロゴ + ユーザーメニュー + サイドバー開閉ボタン（オプション））
 */

import { Box, styled, Typography } from '@mui/material';
import Link from 'next/link';
import { ROUTES } from '@/lib/constants';

/**
 * コードアイコンコンポーネント（</>記号）
 */
const LogoIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
    <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" />
  </svg>
);

/**
 * サイドバー開閉ボタンアイコン（矩形＋シェブロン）
 */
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
}

const getInitials = (name?: string | null): string => {
  if (!name) return 'U';

  const words = name.trim().split(/\s+/);
  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }

  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
};

export const Header = ({
  user,
  showSidebarToggle = false,
  isSidebarOpen = true,
  onToggleSidebar,
}: HeaderProps) => {
  const initials = getInitials(user?.name);

  return (
    <HeaderContainer>
      <HeaderLeft>
        {/* サイドバー開閉ボタン（showSidebarToggle=trueの場合のみ表示） */}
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

      <HeaderRight>
        <UserMenu href={ROUTES.SETTINGS}>
          <UserAvatar>
            {user?.image ? (
              <AvatarImage src={user.image} alt={user.name || 'User'} />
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

const AvatarImage = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

const UserName = styled(Typography)(({ theme }) => ({
  ...theme.typography.body1, // theme.typographyを使用（16px）
  fontWeight: 500,
  color: '#F1F5F9',

  // モバイルでは非表示
  [theme.breakpoints.down('sm')]: {
    display: 'none',
  },
}));
