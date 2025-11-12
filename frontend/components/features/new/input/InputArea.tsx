'use client';

import { Box, styled } from '@mui/material';
import { ReviewControls } from '@/components/features/shared';
import type { ModelName } from '@/lib/constants';
import { useDeviceType } from '@/lib/constants/breakpoints';
import type { ReviewPerspective } from '@/lib/prompts/reviewPrompts';
import { CodeInput } from './';

interface InputAreaProps {
  onSend: (message: string) => void;
  isGenerating: boolean;
  isAuthenticated: boolean;
  hasApiKey: boolean;
  isOnline: boolean;
  isTinySwallowAvailable?: boolean; // TinySwallow実行可否（ダウンロード済み＋初期化完了）
  selectedModel: ModelName;
  onModelChange: (model: ModelName) => void;
  isInitializing?: boolean;
  onInputChange?: (value: string) => void;
  perspective: ReviewPerspective;
  onPerspectiveChange: (perspective: ReviewPerspective) => void;
  language: string;
  onLanguageChange: (language: string) => void;
  chatInputValue: string;
  originalCode: string; // Original Codeを追加
}

/**
 * 入力エリアコンポーネント
 * Chat UIの入力エリアとコントロール群を含む
 */
const InputArea = ({
  onSend,
  isGenerating,
  isAuthenticated,
  hasApiKey,
  isOnline,
  isTinySwallowAvailable = true,
  selectedModel,
  onModelChange,
  isInitializing = false,
  onInputChange,
  perspective,
  onPerspectiveChange,
  language,
  onLanguageChange,
  chatInputValue,
  originalCode,
}: InputAreaProps) => {
  const { isMobile } = useDeviceType();

  return (
    <InputAreaContainer>
      <InputContainer>
        <CodeInput
          onSend={onSend}
          isGenerating={isGenerating}
          isAuthenticated={isAuthenticated}
          isInitializing={isInitializing}
          onInputChange={onInputChange}
          originalCode={originalCode}
          isOnline={isOnline}
          selectedModel={selectedModel}
        />

        {/* ReviewControls共通コンポーネントを使用 */}
        <ReviewControls
          isAuthenticated={isAuthenticated}
          hasApiKey={hasApiKey}
          isOnline={isOnline}
          isTinySwallowAvailable={isTinySwallowAvailable}
          isInitializing={isInitializing}
          selectedModel={selectedModel}
          onModelChange={onModelChange}
          perspective={perspective}
          onPerspectiveChange={onPerspectiveChange}
          language={language}
          onLanguageChange={onLanguageChange}
          chatInputValue={chatInputValue}
          layout={isMobile ? 'grid' : 'horizontal'}
        />
      </InputContainer>
    </InputAreaContainer>
  );
};

export default InputArea;

// Styled Components

const InputAreaContainer = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderTop: `1px solid ${theme.palette.grey[300]}`,
  paddingTop: theme.spacing(2),
  paddingBottom: theme.spacing(2),
  paddingLeft: '64px',
  paddingRight: '64px',

  [theme.breakpoints.down('md')]: {
    paddingLeft: '32px',
    paddingRight: '32px',
  },

  [theme.breakpoints.down('sm')]: {
    paddingTop: '8px', // モバイル: 上パディング明示
    paddingBottom: '8px', // モバイル: 下パディング明示
    paddingLeft: '8px',
    paddingRight: '8px',
  },
}));

const InputContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
});
