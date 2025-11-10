'use client';

import { History, Layers, Settings } from '@mui/icons-material';
import {
  Box,
  styled,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import type { ChatSessionResponse } from '@/lib/api/sessions';
import { ROUTES } from '@/lib/constants';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  isAuthenticated: boolean;
  recentSessions?: ChatSessionResponse[];
  currentSessionId?: string; // 現在表示中のセッションID（/history/[id]ページで使用）
  showSettingsLinks?: boolean; // Settingsページ専用のページ内リンクを表示
}

/**
 * サイドバーコンポーネント
 * モックアップ準拠の構成:
 * 1. ナビゲーションボタン（New/History/Settings）
 * 2. 履歴セクション（最大5件）
 * 3. ユーザー情報とログイン/ログアウトボタン
 */
const Sidebar = ({
  isOpen,
  onToggle,
  isAuthenticated,
  recentSessions = [],
  currentSessionId,
  showSettingsLinks = false,
}: SidebarProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const pathname = usePathname();
  const router = useRouter();

  // 最新5件の履歴のみ表示
  const displaySessions = recentSessions.slice(0, 5);

  // Settingsページ専用のページ内リンク
  const settingsInternalLinks = [
    { id: 'profile', label: 'プロフィール', href: '#profile' },
    { id: 'api-keys', label: 'APIキー', href: '#api-keys' },
  ];

  const handleLogout = async () => {
    await signOut({ callbackUrl: ROUTES.NEW });
  };

  const handleNavigation = (route: string) => {
    router.push(route);
    if (isMobile) {
      onToggle(); // モバイルではナビゲーション後にサイドバーを閉じる
    }
  };

  // 時間を相対表記に変換
  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 60) {
      return `${diffMinutes}分前`;
    } else if (diffHours < 24) {
      return `${diffHours}時間前`;
    } else if (diffDays < 7) {
      return `${diffDays}日前`;
    } else {
      return date.toLocaleDateString('ja-JP');
    }
  };

  return (
    <>
      {/* モバイル用オーバーレイ */}
      {isMobile && isOpen && <Overlay onClick={onToggle} />}

      {/* サイドバー本体 */}
      <SidebarContainer isOpen={isOpen} isMobile={isMobile}>
        {/* ナビゲーションボタン */}
        <SidebarNav>
          <NavButton
            onClick={() => handleNavigation(ROUTES.NEW)}
            className={pathname === ROUTES.NEW ? 'active' : ''}
          >
            <Layers fontSize="small" />
            <span>New</span>
          </NavButton>

          <NavButton
            onClick={() => handleNavigation(ROUTES.HISTORY)}
            className={pathname === ROUTES.HISTORY ? 'active' : ''}
          >
            <History fontSize="small" />
            <span>History</span>
          </NavButton>

          <NavButton
            onClick={() => handleNavigation(ROUTES.SETTINGS)}
            className={pathname === ROUTES.SETTINGS ? 'active' : ''}
          >
            <Settings fontSize="small" />
            <span>Settings</span>
          </NavButton>
        </SidebarNav>

        {/* Settingsページ専用のページ内リンク */}
        {showSettingsLinks && (
          <SettingsInternalLinks>
            <SectionTitle>ページ内リンク</SectionTitle>
            {settingsInternalLinks.map((link) => (
              <SettingsInternalLink
                key={link.id}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  // ハッシュ変更でスムーズスクロール
                  window.location.hash = link.href;
                  const targetElement = document.querySelector(link.href);
                  if (targetElement) {
                    targetElement.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }
                  if (isMobile) {
                    onToggle(); // モバイルではリンククリック後にサイドバーを閉じる
                  }
                }}
              >
                {link.label}
              </SettingsInternalLink>
            ))}
          </SettingsInternalLinks>
        )}

        {/* 履歴セクション（データがある場合のみ表示） */}
        {recentSessions.length > 0 ? (
          <SidebarHistory>
            <SectionTitle>最近の履歴</SectionTitle>

            {displaySessions.map((item) => {
              const isCurrent = item.id === currentSessionId;
              return (
                <HistoryItem
                  key={item.id}
                  onClick={() => {
                    if (!isCurrent) {
                      handleNavigation(ROUTES.HISTORY_DETAIL(item.id));
                    }
                  }}
                  className={isCurrent ? 'active' : ''}
                  style={{ cursor: isCurrent ? 'default' : 'pointer' }}
                >
                  <HistoryItemTitle>{item.title}</HistoryItemTitle>
                  <HistoryItemMeta>
                    <span>{formatTimeAgo(item.created_at)}</span>
                    <span>・</span>
                    <span>{item.language || 'Unknown'}</span>
                  </HistoryItemMeta>
                </HistoryItem>
              );
            })}
          </SidebarHistory>
        ) : (
          <Box sx={{ flex: 1 }} />
        )}

        {/* フッター（ログイン/ログアウトボタンのみ） */}
        <SidebarFooter>
          {isAuthenticated ? (
            <AuthButton onClick={handleLogout}>ログアウト</AuthButton>
          ) : (
            <AuthButton onClick={() => router.push(ROUTES.LOGIN)}>
              ログイン
            </AuthButton>
          )}
        </SidebarFooter>
      </SidebarContainer>
    </>
  );
};

// Styled Components
const Overlay = styled(Box)({
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.5)',
  zIndex: 1250, // Header (1300) > Overlay (1250) > Sidebar (1240)
});

const SidebarContainer = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isOpen' && prop !== 'isMobile',
})<{ isOpen: boolean; isMobile: boolean }>(({ isOpen, isMobile }) => ({
  position: 'fixed',
  top: '64px',
  left: 0,
  width: '280px',
  height: 'calc(100vh - 64px)',
  backgroundColor: 'white',
  borderRight: '1px solid #E2E8F0',
  transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
  transition: 'transform 200ms ease-in-out',
  zIndex: isMobile ? 1240 : 1100, // モバイル: Overlay (1250) の下、デスクトップ: コンテンツの上
  display: 'flex',
  flexDirection: 'column',
  overflowY: 'auto',
}));

const SidebarNav = styled(Box)({
  padding: '12px',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  borderBottom: '1px solid #E2E8F0',
});

const NavButton = styled('button')(() => ({
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  padding: '12px',
  background: 'transparent',
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
  fontSize: '14px',
  color: '#64748B',
  transition: 'background-color 150ms',
  textAlign: 'left',
  width: '100%',

  '&:hover': {
    backgroundColor: '#F0F9FF',
  },

  '&.active': {
    backgroundColor: '#E0F2FE',
    color: '#0369A1',
    fontWeight: 500,
  },

  '& svg': {
    fontSize: '20px',
  },
}));

const SidebarHistory = styled(Box)({
  flex: 1,
  overflowY: 'auto',
  padding: '12px',
});

const SectionTitle = styled(Typography)({
  fontSize: '11px',
  fontWeight: 600,
  color: '#94A3B8',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginBottom: '12px',
});

const HistoryItem = styled(Box)({
  padding: '12px',
  marginBottom: '8px',
  borderRadius: '8px',
  cursor: 'pointer',
  transition: 'background-color 150ms',

  '&:hover': {
    backgroundColor: '#F0F9FF',
  },

  '&.active': {
    backgroundColor: '#E0F2FE',
    borderLeft: '3px solid #0369A1',
    paddingLeft: '9px', // 12px - 3px (border adjustment)
  },
});

const HistoryItemTitle = styled(Typography)({
  fontSize: '14px',
  fontWeight: 500,
  color: '#1E293B',
  marginBottom: '4px',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

const HistoryItemMeta = styled(Box)({
  fontSize: '12px',
  color: '#94A3B8',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
});

const _EmptyMessage = styled(Typography)({
  fontSize: '14px',
  color: '#94A3B8',
  textAlign: 'center',
  padding: '24px',
});

const SidebarFooter = styled(Box)({
  padding: '12px',
  borderTop: '1px solid #E2E8F0',
});

const AuthButton = styled('button')(() => ({
  width: '100%',
  padding: '12px',
  border: '1px solid #3B82F6',
  backgroundColor: 'white',
  color: '#3B82F6',
  borderRadius: '8px',
  fontSize: '14px',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 150ms',

  '&:hover': {
    backgroundColor: '#F0F9FF',
    borderColor: '#2563EB',
  },
}));

const SettingsInternalLinks = styled(Box)({
  padding: '12px',
  borderBottom: '1px solid #E2E8F0',
});

const SettingsInternalLink = styled('a')({
  display: 'block',
  padding: '12px',
  marginBottom: '8px',
  borderRadius: '8px',
  cursor: 'pointer',
  fontSize: '14px',
  color: '#64748B',
  textDecoration: 'none',
  transition: 'background-color 150ms',

  '&:hover': {
    backgroundColor: '#F0F9FF',
    color: '#0369A1',
  },
});

export default Sidebar;
