'use client';

import { Box, styled } from '@mui/material';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { CHARACTER_LIMITS } from '@/lib/constants';

// コード入力のProps
interface CodeInputProps {
  onSend: (message: string) => void;
  isGenerating?: boolean;
  isAuthenticated?: boolean;
  maxLength?: number;
}

// CodeInputコンポーネント
const CodeInput = ({
  onSend,
  isGenerating = false,
  isAuthenticated = false,
  maxLength,
}: CodeInputProps) => {
  const [value, setValue] = useState('');
  const [isComposing, setIsComposing] = useState(false); // IME入力中かどうか
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 認証状態に応じて入力制限を変更
  const maxChars =
    maxLength ||
    (isAuthenticated
      ? CHARACTER_LIMITS.INPUT.AUTHENTICATED
      : CHARACTER_LIMITS.INPUT.GUEST);
  const charCount = value.length;
  const isOverLimit = charCount > maxChars;

  // テキストエリアの高さ自動調整
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // デスクトップ: 48px、モバイル: 40px
    const minHeight = window.innerWidth < 600 ? 40 : 48;

    // 空の場合はminHeightに設定
    if (!value) {
      textarea.style.height = `${minHeight}px`;
      return;
    }

    // 内容がある場合は自動リサイズ
    // 現在の高さを保持したまま、scrollHeightを測定するためにheight: autoを一時的に設定
    const previousHeight = textarea.style.height;
    textarea.style.height = 'auto';
    const scrollHeight = textarea.scrollHeight;

    // 新しい高さを計算（minHeight以上、200px以下）
    const newHeight = Math.max(minHeight, Math.min(scrollHeight, 200));

    // 高さが変わらない場合は元に戻す（ちらつき防止）
    if (parseInt(previousHeight, 10) === newHeight) {
      textarea.style.height = previousHeight;
    } else {
      textarea.style.height = `${newHeight}px`;
    }
  }, [value]);

  // IME入力開始
  const handleCompositionStart = () => {
    setIsComposing(true);
  };

  // IME入力確定
  const handleCompositionEnd = () => {
    setIsComposing(false);
  };

  // Enterキーで送信、Shift+Enterで改行、IME入力中は送信しない
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  // 送信処理
  const handleSend = () => {
    // 生成中または入力が無効な場合は送信しない
    if (isGenerating || !value.trim() || isOverLimit) return;

    onSend(value.trim());
    setValue('');
  };

  return (
    <InputContainer data-testid="code-input">
      {/* 文字数カウンター（フォーム上部に固定） */}
      <CharCounter isOverLimit={isOverLimit} data-testid="char-counter">
        {charCount.toLocaleString('ja-JP')} / {maxChars.toLocaleString('ja-JP')}{' '}
        文字
      </CharCounter>

      <InputWrapper>
        <InputField
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onCompositionStart={handleCompositionStart}
          onCompositionEnd={handleCompositionEnd}
          placeholder="コードと質問を入力..."
          rows={1}
        />

        {/* 送信ボタン */}
        <SendButton
          onClick={handleSend}
          disabled={isGenerating || !value.trim() || isOverLimit}
          isGenerating={isGenerating}
          data-testid="send-button"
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
  gap: '8px',
});

const CharCounter = styled('span', {
  shouldForwardProp: (prop) => prop !== 'isOverLimit',
})<{ isOverLimit: boolean }>(({ theme, isOverLimit }) => ({
  ...theme.typography.caption, // theme.typographyを使用（12px）
  color: isOverLimit ? theme.palette.error.main : theme.palette.grey[600],
  fontWeight: isOverLimit ? 600 : 400,
  textAlign: 'right',
  pointerEvents: 'none',
}));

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
