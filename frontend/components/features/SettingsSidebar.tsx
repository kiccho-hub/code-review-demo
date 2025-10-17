'use client';

/**
 * 設定ページのサイドバーナビゲーション
 * URLハッシュベースでアクティブ状態を管理
 */

import KeyIcon from '@mui/icons-material/Key';
import PersonIcon from '@mui/icons-material/Person';
import SecurityIcon from '@mui/icons-material/Security';
import SettingsIcon from '@mui/icons-material/Settings';
import {
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  styled,
} from '@mui/material';
import { useEffect, useState } from 'react';

// サイドバーのラッパー
// モックアップ仕様: stickyポジションは使用せず、ページと一緒にスクロール
const SidebarWrapper = styled(Box)(({ theme }) => ({
  width: 280,
  backgroundColor: 'white',
  borderRight: `1px solid ${theme.palette.grey[200]}`,
  overflowY: 'auto', // サイドバー内の独立スクロール
  padding: theme.spacing(3), // px
  [theme.breakpoints.down('md')]: {
    display: 'none', // モバイルでは非表示
  },
}));

// ナビゲーションリンク
const NavListItemButton = styled(ListItemButton, {
  shouldForwardProp: (prop) => prop !== 'isActive',
})<{ isActive?: boolean }>(({ theme, isActive }) => ({
  borderRadius: theme.spacing(1.5), // --radius-lg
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

// ナビゲーション項目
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
  // {
  //   id: 'notifications',
  //   label: '通知',
  //   icon: <NotificationsIcon />,
  //   href: '#notifications',
  // },
  {
    id: 'security',
    label: 'セキュリティ',
    icon: <SecurityIcon />,
    href: '#security',
  },
];

export const SettingsSidebar = () => {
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
                  fontSize: '1rem',
                  fontWeight: 500,
                }}
              />
            </NavListItemButton>
          </ListItem>
        ))}
      </List>
    </SidebarWrapper>
  );
};

// Styled Components（メインコンポーネントの下に配置）

// ListItemIconのスタイル
const StyledListItemIcon = styled(ListItemIcon)({
  minWidth: 32,
  color: 'inherit',
});

// ListItemTextのスタイル
const StyledListItemText = styled(ListItemText)({});
