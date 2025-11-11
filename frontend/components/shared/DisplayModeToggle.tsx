'use client';

import { Box, styled } from '@mui/material';

interface DisplayModeToggleProps {
  displayMode: 'full-screen' | 'chat';
  onDisplayModeChange: (mode: 'full-screen' | 'chat') => void;
  backgroundColor?: 'dark' | 'light'; // 背景色テーマ（dark: Header用、light: ChatHeader用）
}

/**
 * 表示モード切替トグルコンポーネント
 * フルスクリーンモードとChatモードを切り替えるためのUIコンポーネント
 * - デスクトップ: Headerの中央に配置（dark背景）
 * - モバイル: ChatHeaderに配置（light背景）
 */
const DisplayModeToggle = ({
  displayMode,
  onDisplayModeChange,
  backgroundColor = 'dark',
}: DisplayModeToggleProps) => {
  return (
    <ToggleContainer backgroundColor={backgroundColor}>
      <ToggleButton
        backgroundColor={backgroundColor}
        className={displayMode === 'full-screen' ? 'active' : ''}
        onClick={() => onDisplayModeChange('full-screen')}
      >
        フルスクリーン
      </ToggleButton>
      <ToggleButton
        backgroundColor={backgroundColor}
        className={displayMode === 'chat' ? 'active' : ''}
        onClick={() => onDisplayModeChange('chat')}
      >
        Chatモード
      </ToggleButton>
    </ToggleContainer>
  );
};

export default DisplayModeToggle;

const ToggleContainer = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'backgroundColor',
})<{ backgroundColor: 'dark' | 'light' }>(({ theme, backgroundColor }) => ({
  display: 'flex',
  backgroundColor:
    backgroundColor === 'dark'
      ? 'rgba(255, 255, 255, 0.2)' // dark: Header用（青背景に対応）
      : 'rgba(0, 0, 0, 0.05)', // light: ChatHeader用（白背景に対応）
  borderRadius: theme.shape.borderRadius,
  padding: '2px',
}));

const ToggleButton = styled('button', {
  shouldForwardProp: (prop) => prop !== 'backgroundColor',
})<{ backgroundColor: 'dark' | 'light' }>(({ theme, backgroundColor }) => ({
  padding: '6px 12px',
  background: 'transparent',
  border: 'none',
  color: backgroundColor === 'dark' ? 'white' : theme.palette.text.primary, // dark: 白色、light: 黒色
  cursor: 'pointer',
  borderRadius: '6px',
  fontSize: '0.875rem',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  whiteSpace: 'nowrap',

  '&.active':
    backgroundColor === 'dark'
      ? {
          background: 'white', // dark: 白背景
          color: theme.palette.primary.main, // テキストは青色
          fontWeight: 600,
        }
      : {
          background: theme.palette.primary.main, // light: 青背景
          color: 'white', // テキストは白色
          fontWeight: 600,
        },

  '&:hover:not(.active)': {
    background:
      backgroundColor === 'dark'
        ? 'rgba(255, 255, 255, 0.25)'
        : 'rgba(0, 0, 0, 0.1)',
  },
}));
