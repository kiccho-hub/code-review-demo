'use client';

import { Box, styled } from '@mui/material';
import type { ModelName } from '@/lib/constants';
import { BREAKPOINTS, useDeviceType } from '@/lib/constants/breakpoints';
import { ModelSelector } from '../model';
import { CodeInput } from './';

interface InputAreaProps {
  onSend: (message: string) => void;
  isGenerating: boolean;
  isAuthenticated: boolean;
  hasApiKey: boolean;
  isOnline: boolean;
  selectedModel: ModelName;
  onModelChange: (model: ModelName) => void;
  isInitializing?: boolean; // 初期化中フラグを追加
}

/**
 * 入力エリアコンポーネント
 * モバイルでは2x2グリッドレイアウト
 */
const InputArea = ({
  onSend,
  isGenerating,
  isAuthenticated,
  hasApiKey,
  isOnline,
  selectedModel,
  onModelChange,
  isInitializing = false,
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
        />

        {/* デスクトップ・タブレット: 横並び、モバイル: 2x2グリッド */}
        {isMobile ? (
          <MobileControlGrid>
            {/* モバイル2x2グリッド（上段：モデル選択、下段：言語・送信） */}
            {isAuthenticated && (
              <GridItem>
                <ModelSelector
                  isAuthenticated={isAuthenticated}
                  hasApiKey={hasApiKey}
                  isOnline={isOnline}
                  selectedModel={selectedModel}
                  onModelChange={onModelChange}
                />
              </GridItem>
            )}
            {/* 将来的に観点セレクタ、言語入力、送信ボタンなどを配置 */}
          </MobileControlGrid>
        ) : (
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
          </SelectorsRow>
        )}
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

// モバイル用2x2グリッドコンテナ
const MobileControlGrid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gridTemplateRows: '1fr 1fr',
  gap: theme.spacing(1),
  marginTop: theme.spacing(1),
}));

// グリッドアイテム
const GridItem = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: theme.spacing(0.5),
}));
