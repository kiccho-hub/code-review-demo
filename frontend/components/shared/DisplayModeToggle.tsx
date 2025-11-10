'use client';

import { Box, styled } from '@mui/material';

interface DisplayModeToggleProps {
  displayMode: 'full-screen' | 'chat';
  onDisplayModeChange: (mode: 'full-screen' | 'chat') => void;
}

/**
 * 表示モード切替トグルコンポーネント
 * フルスクリーンモードとChatモードを切り替えるためのUIコンポーネント
 * デスクトップではHeaderの中央に、モバイルではChatHeaderの下に配置される
 */
const DisplayModeToggle = ({
  displayMode,
  onDisplayModeChange,
}: DisplayModeToggleProps) => {
  return (
    <ToggleContainer>
      <ToggleButton
        className={displayMode === 'full-screen' ? 'active' : ''}
        onClick={() => onDisplayModeChange('full-screen')}
      >
        フルスクリーン
      </ToggleButton>
      <ToggleButton
        className={displayMode === 'chat' ? 'active' : ''}
        onClick={() => onDisplayModeChange('chat')}
      >
        Chatモード
      </ToggleButton>
    </ToggleContainer>
  );
};

export default DisplayModeToggle;

const ToggleContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  backgroundColor: 'rgba(255, 255, 255, 0.2)',
  borderRadius: theme.shape.borderRadius,
  padding: '2px',
}));

const ToggleButton = styled('button')(({ theme }) => ({
  padding: '6px 12px',
  background: 'transparent',
  border: 'none',
  color: 'white', // 白色に変更（視認性向上）
  cursor: 'pointer',
  borderRadius: '6px',
  fontSize: '0.875rem',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  whiteSpace: 'nowrap',

  '&.active': {
    background: 'white', // アクティブ時は白背景
    color: theme.palette.primary.main, // テキストは青色
    fontWeight: 600,
  },

  '&:hover:not(.active)': {
    background: 'rgba(255, 255, 255, 0.25)',
  },
}));
