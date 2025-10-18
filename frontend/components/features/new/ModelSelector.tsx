'use client';

import { Box, styled } from '@mui/material';
import { useState, useRef, useEffect } from 'react';

// モデル選択のオプション
interface ModelOption {
  value: 'tinyswallow' | 'gpt4o';
  label: string;
  icon: string;
}

const modelOptions: ModelOption[] = [
  {
    value: 'tinyswallow',
    label: 'TinySwallow-1.5B',
    icon: '🐦',
  },
  { value: 'gpt4o', label: 'GPT-4o', icon: '🤖' },
];

// ModelSelectorのProps
interface ModelSelectorProps {
  isAuthenticated: boolean;
  hasApiKey?: boolean;
}

// ModelSelectorコンポーネント
const ModelSelector = ({
  isAuthenticated,
  hasApiKey = false,
}: ModelSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelOption>(
    modelOptions[0]
  );
  const containerRef = useRef<HTMLDivElement>(null);

  // GPT-4oの利用可否判定
  const canSelectGPT4o = isAuthenticated && hasApiKey;

  // 外側クリックで閉じる処理
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    // Escapeキーで閉じる処理
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscapeKey);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  const handleSelectOption = (option: ModelOption) => {
    // GPT-4oが無効な場合は選択不可
    if (option.value === 'gpt4o' && !canSelectGPT4o) return;

    setSelectedModel(option);
    setIsOpen(false);
  };

  return (
    <SelectContainer
      ref={containerRef}
      isOpen={isOpen}
      data-testid="model-selector"
    >
      {/* ゲストユーザー向けヒント */}
      {!isAuthenticated && (
        <GuestHint>
          <InfoIcon />
          ログインしてGPT-4oを利用
        </GuestHint>
      )}

      {/* トリガーボタン */}
      <SelectTrigger onClick={handleToggle} type="button">
        <SelectValue>
          {selectedModel.icon} {selectedModel.label}
        </SelectValue>
        <ArrowIcon isOpen={isOpen} />
      </SelectTrigger>

      {/* ドロップダウンメニュー（上に表示） */}
      <SelectDropdown isOpen={isOpen} dropdownPosition="top">
        {modelOptions.map((option) => {
          const isDisabled = option.value === 'gpt4o' && !canSelectGPT4o;

          return (
            <SelectOption
              key={option.value}
              onClick={() => handleSelectOption(option)}
              isSelected={selectedModel.value === option.value}
              isDisabled={isDisabled}
              data-testid={`model-option-${option.value}`}
            >
              <OptionLabel>
                {option.icon} {option.label}
                {isDisabled && (
                  <LockIconWrapper>
                    <LockIcon />
                  </LockIconWrapper>
                )}
              </OptionLabel>
              <CheckIcon isVisible={selectedModel.value === option.value} />
            </SelectOption>
          );
        })}
      </SelectDropdown>
    </SelectContainer>
  );
};

export default ModelSelector;

// 情報アイコンSVG（ゲストユーザー向けヒント用）
const InfoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
    <path
      fillRule="evenodd"
      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
      clipRule="evenodd"
    />
  </svg>
);

// ロックアイコンSVG（GPT-4o無効時用）
const LockIcon = () => (
  <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
    <path
      fillRule="evenodd"
      d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
      clipRule="evenodd"
    />
  </svg>
);

// 矢印アイコンSVG
const ArrowIcon = ({ isOpen }: { isOpen: boolean }) => (
  <svg
    width="12"
    height="8"
    viewBox="0 0 12 8"
    fill="none"
    style={{
      transition: 'transform 0.2s ease',
      transform: isOpen ? 'rotate(180deg)' : 'rotate(0)',
    }}
  >
    <path
      d="M1 1.5L6 6.5L11 1.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// チェックマークアイコンSVG
const CheckIcon = ({ isVisible }: { isVisible: boolean }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 20 20"
    fill="currentColor"
    style={{
      opacity: isVisible ? 1 : 0,
      transition: 'opacity 0.2s ease',
      color: '#3B82F6',
    }}
  >
    <path
      fillRule="evenodd"
      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
      clipRule="evenodd"
    />
  </svg>
);

// Styled Components

const SelectContainer = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isOpen',
})<{ isOpen: boolean }>(({ theme }) => ({
  position: 'relative',
  minWidth: '180px',
}));

const SelectTrigger = styled('button')(({ theme }) => ({
  width: '100%',
  padding: theme.spacing(1, 5, 1, 2),
  border: `1px solid ${theme.palette.grey[400]}`,
  borderRadius: theme.shape.borderRadius,
  fontSize: '0.875rem',
  color: theme.palette.text.primary,
  backgroundColor: 'white',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  position: 'relative',

  '&:hover': {
    borderColor: theme.palette.grey[500],
    backgroundColor: theme.palette.grey[50],
  },

  '&:focus': {
    outline: 'none',
    borderColor: theme.palette.primary.main,
    boxShadow: `0 0 0 2px rgba(59, 130, 246, 0.1)`,
  },
}));

const SelectValue = styled('span')({
  flex: 1,
  textAlign: 'left',
});

const SelectDropdown = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isOpen' && prop !== 'dropdownPosition',
})<{ isOpen: boolean; dropdownPosition?: 'top' | 'bottom' }>(
  ({ theme, isOpen, dropdownPosition = 'bottom' }) => ({
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: 'white',
    border: `1px solid ${theme.palette.grey[300]}`,
    borderRadius: '16px',
    boxShadow: theme.shadows[8],
    overflow: 'hidden',
    maxHeight: '300px',
    overflowY: 'auto',
    zIndex: 1000,
    opacity: isOpen ? 1 : 0,
    visibility: isOpen ? 'visible' : 'hidden',
    transition: 'all 0.2s ease',

    // 上に表示
    ...(dropdownPosition === 'top' && {
      bottom: 'calc(100% + 4px)',
      top: 'auto',
      transform: isOpen ? 'translateY(0)' : 'translateY(8px)',
    }),

    // 下に表示
    ...(dropdownPosition === 'bottom' && {
      top: 'calc(100% + 4px)',
      bottom: 'auto',
      transform: isOpen ? 'translateY(0)' : 'translateY(-8px)',
    }),
  })
);

const SelectOption = styled('div', {
  shouldForwardProp: (prop) => prop !== 'isSelected' && prop !== 'isDisabled',
})<{ isSelected: boolean; isDisabled: boolean }>(
  ({ theme, isSelected, isDisabled }) => ({
    padding: theme.spacing(1.5, 2),
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    transition: 'background-color 0.2s ease',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '0.875rem',
    color: theme.palette.text.primary,
    opacity: isDisabled ? 0.5 : 1,

    ...(isSelected && {
      backgroundColor: theme.palette.primary.light,
      fontWeight: 500,
    }),

    ...(!isDisabled && {
      '&:hover': {
        backgroundColor: isSelected
          ? theme.palette.primary.light
          : theme.palette.action.hover,
      },
    }),
  })
);

const OptionLabel = styled('span')({
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
});

// ゲストユーザー向けヒント
const GuestHint = styled(Box)(({ theme }) => ({
  position: 'absolute',
  bottom: 'calc(100% + 8px)',
  left: 0,
  right: 0,
  backgroundColor: theme.palette.info.light,
  color: theme.palette.info.dark,
  padding: theme.spacing(1, 1.5),
  borderRadius: theme.shape.borderRadius,
  fontSize: '0.75rem',
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  boxShadow: theme.shadows[2],

  '& svg': {
    flexShrink: 0,
  },
}));

// ロックアイコンのラッパー
const LockIconWrapper = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  color: theme.palette.grey[500],
}));
