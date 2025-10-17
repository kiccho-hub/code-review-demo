'use client';

/**
 * Headerコンポーネント
 * アプリケーション全体のヘッダー（ロゴ + ユーザーメニュー）
 */

import { Box, styled, Typography } from '@mui/material';
import Link from 'next/link';

const LogoIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
    <path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
  </svg>
);

interface HeaderProps {
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

const getInitials = (name?: string | null): string => {
  if (!name) return 'U';

  const words = name.trim().split(/\s+/);
  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }

  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
};

export const Header = ({ user }: HeaderProps) => {
  const initials = getInitials(user?.name);

  return (
    <HeaderContainer>
      <HeaderLeft>
        <LogoLink href="/">
          <LogoIcon />
          <span>AI Code Reviewer</span>
        </LogoLink>
      </HeaderLeft>

      <HeaderRight>
        <UserMenu href="/settings">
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

const LogoLink = styled(Link)({
  fontSize: '1.25rem',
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
});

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

const UserAvatar = styled(Box)({
  width: '32px',
  height: '32px',
  borderRadius: '9999px',
  backgroundColor: '#3B82F6',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 600,
  fontSize: '0.875rem',
  color: 'white',
  overflow: 'hidden',
});

const AvatarImage = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

const UserName = styled(Typography)({
  fontSize: '1rem',
  fontWeight: 500,
  color: '#F1F5F9',
});
