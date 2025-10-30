'use client';

import { Box, styled } from '@mui/material';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { CHARACTER_LIMITS, MODEL_NAMES, type ModelName } from '@/lib/constants';

interface CodeInputProps {
  onSend: (message: string) => void;
  isGenerating?: boolean;
  isAuthenticated?: boolean;
  isInitializing?: boolean; // 初期化中フラグを追加
  maxLength?: number;
  onInputChange?: (value: string) => void; // 入力値変更時のコールバック
  originalCode?: string; // Original Codeの有無をチェックするために追加
  isOnline?: boolean; // Phase 13: オンライン状態
  selectedModel?: ModelName; // Phase 13: 選択されたモデル
}

/**
 * コード入力コンポーネント
 */
const CodeInput = ({
  onSend,
  isGenerating = false,
  isAuthenticated = false,
  isInitializing = false, // 初期化中フラグを受け取る
  maxLength,
  onInputChange,
  originalCode = '', // Original Codeを受け取る
  isOnline = true, // Phase 13: デフォルトはオンライン
  selectedModel = MODEL_NAMES.TINYSWALLOW, // Phase 13: デフォルトはTinySwallow
}: CodeInputProps) => {
  const [value, setValue] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 入力値が変更された時に親コンポーネントに通知
  const handleValueChange = (newValue: string) => {
    setValue(newValue);
    onInputChange?.(newValue);
  };

  const maxChars =
    maxLength ||
    (isAuthenticated
      ? CHARACTER_LIMITS.INPUT.AUTHENTICATED
      : CHARACTER_LIMITS.INPUT.GUEST);
  const isOverLimit = value.length > maxChars;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const minHeight = window.innerWidth < 600 ? 40 : 48;

    if (!value) {
      textarea.style.height = `${minHeight}px`;
      return;
    }

    // scrollHeightを測定するために一時的にautoに設定
    const previousHeight = textarea.style.height;
    textarea.style.height = 'auto';
    const scrollHeight = textarea.scrollHeight;

    const newHeight = Math.max(minHeight, Math.min(scrollHeight, 200));

    if (parseInt(previousHeight, 10) === newHeight) {
      textarea.style.height = previousHeight;
    } else {
      textarea.style.height = `${newHeight}px`;
    }
  }, [value]);

  const handleCompositionStart = () => {
    setIsComposing(true);
  };

  const handleCompositionEnd = () => {
    setIsComposing(false);
  };

  /**
   * キーボードイベントハンドラ
   * Enterキーで送信、Shift+Enterで改行
   */
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  /**
   * メッセージ送信処理
   * Phase 13: GPT-4o選択時かつオフライン時は送信不可
   */
  const handleSend = () => {
    // Original Codeがない、初期化中、生成中、文字数オーバーの場合は送信しない
    // Phase 13: GPT-4o選択時かつオフライン時も送信不可
    // チャット入力値が空でもレビュー実行可能（レビュー観点に基づくレビュー）
    if (
      !originalCode.trim() ||
      isInitializing ||
      isGenerating ||
      isOverLimit ||
      (selectedModel === MODEL_NAMES.GPT4O && !isOnline)
    )
      return;

    onSend(value.trim());
    handleValueChange(''); // 送信後は空にする
  };

  return (
    <InputContainer data-testid="code-input">
      <InputWrapper>
        <InputField
          ref={textareaRef}
          value={value}
          onChange={(e) => handleValueChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onCompositionStart={handleCompositionStart}
          onCompositionEnd={handleCompositionEnd}
          placeholder="コードと質問を入力..."
          rows={1}
        />

        {/* 送信ボタン */}
        <SendButton
          onClick={handleSend}
          disabled={
            !originalCode.trim() ||
            isInitializing ||
            isGenerating ||
            isOverLimit ||
            (selectedModel === MODEL_NAMES.GPT4O && !isOnline)
          }
          isGenerating={isGenerating}
          data-testid="send-button"
          title={
            selectedModel === MODEL_NAMES.GPT4O && !isOnline
              ? 'オフライン時はGPT-4oを使用できません'
              : undefined
          }
        >
          {isGenerating ? <LoadingSpinner /> : <PaperPlaneIcon />}
        </SendButton>
      </InputWrapper>
    </InputContainer>
  );
};

export default CodeInput;

// 紙飛行機アイコン（送信）
const PaperPlaneIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor">
    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
  </svg>
);

// ローディングスピナー（生成中）
const LoadingSpinner = () => (
  <SpinnerContainer>
    <svg viewBox="0 0 24 24" fill="none">
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="31.415 31.415"
        transform="rotate(-90 12 12)"
      />
    </svg>
  </SpinnerContainer>
);

// Styled Components

const InputContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
});

const InputWrapper = styled(Box)(({ theme }) => ({
  position: 'relative',
  display: 'flex',
  gap: theme.spacing(1),
  alignItems: 'flex-end',
}));

const InputField = styled('textarea')(({ theme }) => ({
  flex: 1,
  minHeight: '48px',
  maxHeight: '200px',
  padding: theme.spacing(1.5, 2),
  border: `2px solid ${theme.palette.grey[400]}`,
  borderRadius: '24px',
  ...theme.typography.body1, // theme.typographyを使用（16px、lineHeight: 1.5）
  fontFamily: theme.typography.fontFamily,
  resize: 'none',
  overflow: 'hidden', // スクロールバーを表示しない
  transition: 'border-color 0.2s ease',

  '&:focus': {
    outline: 'none',
    borderColor: theme.palette.primary.main,
  },

  '&::placeholder': {
    color: theme.palette.grey[500],
  },

  '&:disabled': {
    backgroundColor: theme.palette.grey[100],
    cursor: 'not-allowed',
  },

  // モバイル対応
  [theme.breakpoints.down('sm')]: {
    minHeight: '40px',
    padding: theme.spacing(1, 1.5),
    borderRadius: '20px',
  },
}));

const SendButton = styled('button', {
  shouldForwardProp: (prop) => prop !== 'isGenerating',
})<{ isGenerating: boolean }>(({ theme, isGenerating }) => ({
  padding: theme.spacing(1.5),
  backgroundColor: theme.palette.primary.main,
  color: 'white',
  border: 'none',
  borderRadius: '16px',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '52px',
  height: '52px',
  flexShrink: 0,
  position: 'relative',

  '&:hover:not(:disabled)': {
    backgroundColor: theme.palette.primary.dark,
    boxShadow: theme.shadows[4],
  },

  '&:disabled': {
    opacity: isGenerating ? 0.8 : 0.5,
    cursor: isGenerating ? 'wait' : 'not-allowed',
    backgroundColor: isGenerating
      ? theme.palette.primary.main
      : theme.palette.grey[400],
  },

  '& svg': {
    width: '20px',
    height: '20px',
  },

  // モバイル対応
  [theme.breakpoints.down('sm')]: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',

    '& svg': {
      width: '16px',
      height: '16px',
    },
  },
}));

const SpinnerContainer = styled('div')({
  animation: 'spin 1s linear infinite',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',

  '@keyframes spin': {
    '0%': {
      transform: 'rotate(0deg)',
    },
    '100%': {
      transform: 'rotate(360deg)',
    },
  },
});
