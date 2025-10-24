'use client';

import { Box, styled } from '@mui/material';
import type { ModelName } from '@/lib/constants';
import { ModelSelector, ReviewStyleSelector } from '../model';
import { CodeInput } from './';

interface InputAreaProps {
  onSend: (message: string) => void;
  isGenerating: boolean;
  isAuthenticated: boolean;
  hasApiKey: boolean;
  isOnline: boolean;
  selectedModel: ModelName;
  onModelChange: (model: ModelName) => void;
  reviewStyle: 'review' | 'explain';
  onReviewStyleChange: (style: 'review' | 'explain') => void;
  isInitializing?: boolean; // 初期化中フラグを追加
}

/**
 * 入力エリアコンポーネント
 */
const InputArea = ({
  onSend,
  isGenerating,
  isAuthenticated,
  hasApiKey,
  isOnline,
  selectedModel,
  onModelChange,
  reviewStyle,
  onReviewStyleChange,
  isInitializing = false, // 初期化中フラグを受け取る
}: InputAreaProps) => {
  return (
    <InputAreaContainer>
      <InputContainer>
        <CodeInput
          onSend={onSend}
          isGenerating={isGenerating}
          isAuthenticated={isAuthenticated}
          isInitializing={isInitializing} // CodeInputに渡す
        />

        <SelectorsRow>
          {isAuthenticated && (
            <SelectorWrapper>
              <ModelSelector
                isAuthenticated={isAuthenticated}
                hasApiKey={hasApiKey}
                isOnline={isOnline}
                selectedModel={selectedModel}
                onModelChange={onModelChange}
              />
            </SelectorWrapper>
          )}

          <SelectorWrapper>
            <ReviewStyleSelector
              value={reviewStyle}
              onChange={onReviewStyleChange}
            />
          </SelectorWrapper>
        </SelectorsRow>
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
    paddingLeft: '16px',
    paddingRight: '16px',
  },
}));

const InputContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
});

const SelectorsRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row', // デスクトップもモバイルも常に横並び
  alignItems: 'flex-start',
  gap: theme.spacing(2),
}));

const SelectorWrapper = styled(Box)(({ theme }) => ({
  flex: 1,
  minWidth: '200px',

  [theme.breakpoints.down('sm')]: {
    minWidth: 'auto',
    width: '100%',
  },
}));
