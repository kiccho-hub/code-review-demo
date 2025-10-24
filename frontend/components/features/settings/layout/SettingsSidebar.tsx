'use client';

/**
 * 設定ページのサイドバーナビゲーション
 * URLハッシュベースでアクティブ状態を管理
 */

import KeyIcon from '@mui/icons-material/Key';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import SecurityIcon from '@mui/icons-material/Security';
import SettingsIcon from '@mui/icons-material/Settings';
import {
  Box,
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  styled,
} from '@mui/material';
import { signOut } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { ROUTES } from '@/lib/constants';
import { settingsTheme } from '@/lib/theme/settingsTheme';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  href: string;
}

const navItems: NavItem[] = [
  {
    id: 'profile',
    label: 'プロフィール',
    icon: <PersonIcon />,
    href: '#profile',
  },
  {
    id: 'api-keys',
    label: 'APIキー',
    icon: <KeyIcon />,
    href: '#api-keys',
  },
  {
    id: 'preferences',
    label: '環境設定',
    icon: <SettingsIcon />,
    href: '#preferences',
  },
  {
    id: 'security',
    label: 'セキュリティ',
    icon: <SecurityIcon />,
    href: '#security',
  },
];

const SettingsSidebar = () => {
  const [activeSection, setActiveSection] = useState<string>('profile');

  useEffect(() => {
    // 初期ロード時のハッシュを取得
    const hash = window.location.hash.replace('#', '') || 'profile';
    setActiveSection(hash);

    // ハッシュ変更イベントリスナー
    const handleHashChange = () => {
      const newHash = window.location.hash.replace('#', '') || 'profile';
      setActiveSection(newHash);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // ハッシュナビゲーション（スムーズスクロール）
  const handleNavClick = (itemId: string) => {
    // ハッシュを設定
    window.location.hash = `#${itemId}`;
    setActiveSection(itemId);

    // スムーズスクロール
    const targetElement = document.getElementById(itemId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <SidebarWrapper>
      {/* セクションリンク（スクロール可能） */}
      <SectionLinksContainer>
        <List>
          {navItems.map((item) => (
            <ListItem key={item.id} disablePadding>
              <NavListItemButton
                isActive={activeSection === item.id}
                onClick={() => handleNavClick(item.id)}
              >
                <StyledListItemIcon>{item.icon}</StyledListItemIcon>
                <StyledListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: settingsTheme.typography.body1.fontSize,
                    lineHeight: settingsTheme.typography.body1.lineHeight,
                    fontWeight: 500,
                  }}
                />
              </NavListItemButton>
            </ListItem>
          ))}
        </List>
      </SectionLinksContainer>

      {/* ログアウトボタン（下部固定） */}
      <LogoutButtonWrapper>
        <Button
          fullWidth
          variant="outlined"
          color="primary"
          startIcon={<LogoutIcon />}
          onClick={() => signOut({ callbackUrl: ROUTES.NEW })}
        >
          ログアウト
        </Button>
      </LogoutButtonWrapper>
    </SidebarWrapper>
  );
};

export default SettingsSidebar;

const SidebarWrapper = styled(Box)(({ theme }) => ({
  // 固定配置でスクロール時も常に表示
  position: 'fixed',
  top: 64, // Headerの下から開始
  left: 0,
  width: 280,
  height: 'calc(100vh - 64px)', // Header高さを引いた高さ
  backgroundColor: 'white',
  borderRight: `1px solid ${theme.palette.grey[200]}`,
  display: 'flex',
  flexDirection: 'column',
  // z-index階層: Header (1300) > Sidebar (1200)
  zIndex: theme.zIndex.drawer, // 1200
  overflowY: 'auto', // 縦スクロール有効
  padding: `${theme.spacing(1)} ${theme.spacing(2)}`,
  [theme.breakpoints.down('md')]: {
    display: 'none',
  },
}));

const NavListItemButton = styled(ListItemButton, {
  shouldForwardProp: (prop) => prop !== 'isActive',
})<{ isActive?: boolean }>(({ theme, isActive }) => ({
  borderRadius: theme.spacing(1.5),
  marginBottom: theme.spacing(2),
  padding: theme.spacing(1.5, 2),
  border: isActive
    ? `1px solid ${theme.palette.primary[200]}`
    : '1px solid transparent',
  backgroundColor: isActive ? 'white' : 'transparent',
  boxShadow: isActive ? '0 1px 3px rgba(0, 0, 0, 0.05)' : 'none',
  color: isActive ? theme.palette.primary[700] : theme.palette.grey[700],
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    backgroundColor: theme.palette.grey[50],
    color: theme.palette.primary[600],
  },
}));

const StyledListItemIcon = styled(ListItemIcon)({
  minWidth: 32,
  color: 'inherit',
});

const StyledListItemText = styled(ListItemText)({});

const SectionLinksContainer = styled(Box)(({ theme }) => ({
  flex: 1, // 残りのスペースを占有
  overflowY: 'auto', // 独立スクロール可能
  paddingTop: theme.spacing(2),
  paddingBottom: theme.spacing(2),
}));

const LogoutButtonWrapper = styled(Box)(({ theme }) => ({
  position: 'sticky', // スクロールしても下部に固定
  bottom: 0,
  padding: theme.spacing(3),
  backgroundColor: 'white',
  borderTop: `1px solid ${theme.palette.grey[200]}`,
  marginTop: 'auto', // サイドバー下部に配置
}));
