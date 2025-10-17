'use client';

import { Box, styled } from '@mui/material';
import { useState } from 'react';

// サイドバーのPropsインターフェース
interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

// サイドバーコンポーネント
const Sidebar = ({ isOpen, onToggle }: SidebarProps) => {
  return (
    <SidebarContainer isOpen={isOpen} data-testid="sidebar">
      {/* サイドバーヘッダー */}
      <SidebarHeader>
        <NewChatButton>
          <PlusIcon />
          新しいチャット
        </NewChatButton>
        <HistoryTitle>履歴</HistoryTitle>
      </SidebarHeader>

      {/* サイドバーコンテンツ */}
      <SidebarContent>
        <HistoryList data-testid="history-list">
          <EmptyMessage>履歴なし</EmptyMessage>
        </HistoryList>
      </SidebarContent>
    </SidebarContainer>
  );
};

export default Sidebar;

// PlusアイコンSVG
const PlusIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
    <path
      d="M10 5v10M5 10h10"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

// Styled Components

const SidebarContainer = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isOpen',
})<{ isOpen: boolean }>(({ theme, isOpen }) => ({
  width: '280px',
  backgroundColor: theme.palette.grey[100],
  borderRight: `1px solid ${theme.palette.grey[300]}`,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  transition: 'width 0.3s ease, margin-left 0.3s ease',

  // 閉じている場合
  ...(isOpen === false && {
    width: 0,
    marginLeft: 0,
    borderRight: 'none',
  }),

  // モバイル: 絶対位置配置
  [theme.breakpoints.down('sm')]: {
    position: 'absolute',
    left: 0,
    top: '64px', // ヘッダー高さ
    height: 'calc(100vh - 64px)',
    zIndex: theme.zIndex.appBar - 1,
    transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
    width: '280px',
    transition: 'transform 0.3s ease',
  },
}));

const SidebarHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2),
  borderBottom: `1px solid ${theme.palette.grey[300]}`,
}));

const NewChatButton = styled('button')(({ theme }) => ({
  width: '100%',
  padding: theme.spacing(1.5, 2),
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  fontSize: '1rem',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(2),

  '&:hover': {
    boxShadow: theme.shadows[4],
    transform: 'translateY(-1px)',
  },

  '&:active': {
    transform: 'translateY(0)',
  },
}));

const HistoryTitle = styled('div')(({ theme }) => ({
  fontSize: '0.75rem',
  fontWeight: 600,
  color: theme.palette.grey[600],
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  padding: `0 ${theme.spacing(1)}`,
}));

const SidebarContent = styled(Box)({
  flex: 1,
  overflowY: 'auto',
  padding: '8px',
});

const HistoryList = styled('ul')({
  listStyle: 'none',
  padding: 0,
  margin: 0,
});

const EmptyMessage = styled('li')(({ theme }) => ({
  padding: theme.spacing(3, 2),
  textAlign: 'center',
  fontSize: '0.875rem',
  color: theme.palette.grey[500],
}));
