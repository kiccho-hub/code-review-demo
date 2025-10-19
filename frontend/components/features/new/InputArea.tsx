'use client';

import { Box, styled } from '@mui/material';
import type { ModelName } from '@/lib/constants';
import CodeInput from './CodeInput';
import ModelSelector from './ModelSelector';
import { ReviewStyleSelector } from './ReviewStyleSelector';

// InputAreaのProps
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
  onStopGenerating: () => void;
}

// InputAreaコンポーネント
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
  onStopGenerating,
}: InputAreaProps) => {
  return (
    <InputAreaContainer>
      <InputContainer>
        {/* 入力フィールド */}
        <CodeInput
          onSend={onSend}
          isGenerating={isGenerating}
          isAuthenticated={isAuthenticated}
          onStopGenerating={onStopGenerating}
        />

        {/* モデル選択とレビュースタイル選択（横並び） */}
        <SelectorsRow>
          {/* ゲスト時はModelSelectorを非表示 */}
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

          {/* レビュースタイル選択 */}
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
  alignItems: 'flex-start',
  gap: theme.spacing(2),

  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    gap: theme.spacing(2),
  },
}));

const SelectorWrapper = styled(Box)(({ theme }) => ({
  flex: 1,
  minWidth: '200px',

  [theme.breakpoints.down('sm')]: {
    minWidth: 'auto',
    width: '100%',
  },
}));
