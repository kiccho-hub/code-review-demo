'use client';

import { Box, styled } from '@mui/material';
import { useState, useRef, useEffect, type KeyboardEvent } from 'react';

// コード入力のProps
interface CodeInputProps {
  onSend: (message: string) => void;
  isGenerating?: boolean;
  isAuthenticated?: boolean;
  maxLength?: number;
}

// デフォルトの最大文字数
const DEFAULT_MAX_LENGTH_GUEST = 1000;
const DEFAULT_MAX_LENGTH_AUTH = 20000;

// CodeInputコンポーネント
const CodeInput = ({
  onSend,
  isGenerating = false,
  isAuthenticated = false,
  maxLength,
}: CodeInputProps) => {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 最大文字数を決定
  const maxChars =
    maxLength ||
    (isAuthenticated ? DEFAULT_MAX_LENGTH_AUTH : DEFAULT_MAX_LENGTH_GUEST);
  const charCount = value.length;
  const isOverLimit = charCount > maxChars;

  // テキストエリアの高さ自動調整
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = 'auto';
    const newHeight = Math.min(textarea.scrollHeight, 200);
    textarea.style.height = `${newHeight}px`;
  }, [value]);

  // Enterキーで送信、Shift+Enterで改行
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // 送信処理
  const handleSend = () => {
    if (!value.trim() || isOverLimit || isGenerating) return;

    onSend(value.trim());
    setValue('');
  };

  return (
    <InputWrapper data-testid="code-input">
      <InputField
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="コードと質問を入力... (Shift+Enterで改行、Enterで送信)"
        rows={1}
        disabled={isGenerating}
      />

      {/* 文字数カウンター */}
      <CharCounter isOverLimit={isOverLimit} data-testid="char-counter">
        {charCount.toLocaleString('ja-JP')} / {maxChars.toLocaleString('ja-JP')}{' '}
        文字
      </CharCounter>

      {/* 送信ボタン */}
      <SendButton
        onClick={handleSend}
        disabled={!value.trim() || isOverLimit || isGenerating}
        isGenerating={isGenerating}
        data-testid="send-button"
      >
        {isGenerating ? <StopIcon /> : <PaperPlaneIcon />}
      </SendButton>
    </InputWrapper>
  );
};

export default CodeInput;

// 紙飛行機アイコン（送信）
const PaperPlaneIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor">
    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
  </svg>
);

// 停止アイコン（生成中）
const StopIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor">
    <rect x="6" y="6" width="8" height="8" rx="1" />
  </svg>
);

// Styled Components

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
  fontSize: '1rem',
  fontFamily: theme.typography.fontFamily,
  lineHeight: 1.5,
  resize: 'none',
  overflowY: 'auto',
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
}));

const CharCounter = styled('span', {
  shouldForwardProp: (prop) => prop !== 'isOverLimit',
})<{ isOverLimit: boolean }>(({ theme, isOverLimit }) => ({
  position: 'absolute',
  bottom: '56px',
  right: '64px',
  fontSize: '0.75rem',
  color: isOverLimit ? theme.palette.error.main : theme.palette.grey[600],
  fontWeight: isOverLimit ? 600 : 400,
  pointerEvents: 'none',
}));

const SendButton = styled('button', {
  shouldForwardProp: (prop) => prop !== 'isGenerating',
})<{ isGenerating: boolean }>(({ theme, isGenerating }) => ({
  padding: theme.spacing(1.5),
  backgroundColor: isGenerating
    ? theme.palette.error.main
    : theme.palette.primary.main,
  color: 'white',
  border: 'none',
  borderRadius: '16px',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '48px',
  height: '48px',
  flexShrink: 0,

  '&:hover:not(:disabled)': {
    backgroundColor: isGenerating
      ? theme.palette.error.dark
      : theme.palette.primary.dark,
    boxShadow: theme.shadows[4],
  },

  '&:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed',
  },

  '& svg': {
    width: '20px',
    height: '20px',
  },
}));
