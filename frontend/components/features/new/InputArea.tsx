'use client';

import { Box, styled } from '@mui/material';
import type { ModelName } from '@/lib/constants';
import CodeInput from './CodeInput';
import ModelSelector from './ModelSelector';

// InputAreaのProps
interface InputAreaProps {
  onSend: (message: string) => void;
  isGenerating: boolean;
  isAuthenticated: boolean;
  hasApiKey: boolean;
  isOnline: boolean;
  selectedModel: ModelName;
  onModelChange: (model: ModelName) => void;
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

        {/* モデル選択とヘルプテキスト（FlexBetween配置） */}
        <InputFooterRow>
          {/* ゲスト時はModelSelectorを非表示 */}
          {isAuthenticated && (
            <ModelSelectorWrapper>
              <SettingLabel>モデル:</SettingLabel>
              <ModelSelector
                isAuthenticated={isAuthenticated}
                hasApiKey={hasApiKey}
                isOnline={isOnline}
                selectedModel={selectedModel}
                onModelChange={onModelChange}
              />
            </ModelSelectorWrapper>
          )}

          <InputHelp>💡 コードと質問を入力して、継続的に対話できます</InputHelp>
        </InputFooterRow>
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

const InputFooterRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(2),

  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
}));

const ModelSelectorWrapper = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

const SettingLabel = styled('span')(({ theme }) => ({
  ...theme.typography.caption, // theme.typographyを使用（12px）
  fontWeight: 500,
  color: theme.palette.grey[700],
  whiteSpace: 'nowrap',
}));

const InputHelp = styled('div')(({ theme }) => ({
  ...theme.typography.caption, // theme.typographyを使用（12px）
  color: theme.palette.grey[600],
}));
