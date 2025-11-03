'use client';

import { Box, styled } from '@mui/material';
import { ModelSelector } from '@/components/features/new/model';
import type { ModelName } from '@/lib/constants';
import type { ReviewPerspective } from '@/lib/prompts/reviewPrompts';
import CustomSelect from './CustomSelect';

interface ReviewControlsProps {
  // 認証・ネットワーク状態
  isAuthenticated: boolean;
  hasApiKey: boolean;
  isOnline: boolean;
  isTinySwallowAvailable?: boolean; // TinySwallow実行可否（ダウンロード済み＋初期化完了）
  isInitializing?: boolean; // TinySwallow初期化中フラグ
  // モデル選択
  selectedModel: ModelName;
  onModelChange: (model: ModelName) => void;
  // レビュー観点
  perspective: ReviewPerspective;
  onPerspectiveChange: (perspective: ReviewPerspective) => void;
  // 言語設定
  language: string;
  onLanguageChange: (language: string) => void;
  // チャット入力値（disabled制御用）
  chatInputValue: string;
  // レイアウトモード
  layout?: 'horizontal' | 'grid'; // デフォルトは横並び
}

/**
 * レビュー用コントロール群（共通コンポーネント）
 * モデル選択・レビュー観点・言語設定を含む
 * フルスクリーンモードのControl BarとChatモードのInputAreaで共通使用
 */
const ReviewControls = ({
  isAuthenticated,
  hasApiKey,
  isOnline,
  isTinySwallowAvailable = true,
  isInitializing = false,
  selectedModel,
  onModelChange,
  perspective,
  onPerspectiveChange,
  language,
  onLanguageChange,
  chatInputValue,
  layout = 'horizontal',
}: ReviewControlsProps) => {
  // 観点オプション
  const perspectiveOptions = [
    { value: 'overall', label: '総合評価' },
    { value: 'security', label: 'セキュリティ' },
    { value: 'performance', label: 'パフォーマンス' },
    { value: 'maintainability', label: '保守性' },
    { value: 'readability', label: '可読性' },
  ];

  // 言語オプション
  const languageOptions = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'python', label: 'Python' },
    { value: 'java', label: 'Java' },
    { value: 'go', label: 'Go' },
    { value: 'rust', label: 'Rust' },
    { value: 'cpp', label: 'C++' },
    { value: 'csharp', label: 'C#' },
    { value: 'php', label: 'PHP' },
    { value: 'ruby', label: 'Ruby' },
  ];

  if (layout === 'grid') {
    // グリッドレイアウト（モバイル用）
    return (
      <GridContainer>
        {isAuthenticated && (
          <GridItem>
            <ModelSelector
              isAuthenticated={isAuthenticated}
              hasApiKey={hasApiKey}
              isOnline={isOnline}
              isTinySwallowAvailable={isTinySwallowAvailable}
              isInitializing={isInitializing}
              selectedModel={selectedModel}
              onModelChange={onModelChange}
            />
          </GridItem>
        )}
        <GridItem>
          <CustomSelect
            value={perspective}
            options={perspectiveOptions}
            onChange={(value: string) =>
              onPerspectiveChange(value as ReviewPerspective)
            }
            disabled={chatInputValue.trim().length > 0}
          />
        </GridItem>
        <GridItem>
          <CustomSelect
            value={language}
            options={languageOptions}
            onChange={onLanguageChange}
            placeholder="未選択"
          />
        </GridItem>
      </GridContainer>
    );
  }

  // 横並びレイアウト（デスクトップ用）
  return (
    <HorizontalContainer>
      {isAuthenticated && (
        <ControlWrapper>
          <ModelSelector
            isAuthenticated={isAuthenticated}
            hasApiKey={hasApiKey}
            isOnline={isOnline}
            isTinySwallowAvailable={isTinySwallowAvailable}
            isInitializing={isInitializing}
            selectedModel={selectedModel}
            onModelChange={onModelChange}
          />
        </ControlWrapper>
      )}
      <ControlWrapper>
        <CustomSelect
          value={perspective}
          options={perspectiveOptions}
          onChange={(value: string) =>
            onPerspectiveChange(value as ReviewPerspective)
          }
          disabled={chatInputValue.trim().length > 0}
        />
      </ControlWrapper>
      <ControlWrapper>
        <CustomSelect
          value={language}
          options={languageOptions}
          onChange={onLanguageChange}
          placeholder="未選択"
        />
      </ControlWrapper>
    </HorizontalContainer>
  );
};

export default ReviewControls;

// Styled Components

const HorizontalContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
}));

const ControlWrapper = styled(Box)(({ theme }) => ({
  flex: 1,
  minWidth: '200px',

  [theme.breakpoints.down('sm')]: {
    minWidth: 'auto',
    width: '100%',
  },
}));

const GridContainer = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gridTemplateRows: '1fr 1fr',
  gap: theme.spacing(1),
}));

const GridItem = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: theme.spacing(0.5),
}));
