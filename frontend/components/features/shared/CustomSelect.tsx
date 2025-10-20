'use client';

/**
 * カスタムセレクトコンポーネント（Client Component）
 * MUIスタイルのドロップダウン、アニメーション、チェックアイコン付き
 */

import CheckIcon from '@mui/icons-material/Check';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { Box, styled, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string; // ドロップダウン内部のラベル
}

const CustomSelect = ({
  options,
  value,
  onChange,
  placeholder = '選択してください',
  label,
}: CustomSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // 選択されたオプションのラベル取得
  const selectedOption = options.find((opt) => opt.value === value);
  const displayValue = selectedOption?.label || placeholder;

  // 外部クリックでドロップダウンを閉じる
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Escapeキーでドロップダウンを閉じる
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  // オプション選択時
  const handleSelectOption = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  return (
    <SelectContainer ref={containerRef}>
      <SelectTrigger
        type="button"
        isOpen={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {label && <SelectLabel>{label}</SelectLabel>}
        <DisplayValueText hasLabel={!!label}>{displayValue}</DisplayValueText>
        <ArrowIcon isOpen={isOpen} />
      </SelectTrigger>

      <SelectDropdown isOpen={isOpen}>
        {options.map((option) => (
          <SelectOption
            key={option.value}
            isSelected={option.value === value}
            isDisabled={option.disabled}
            onClick={() => !option.disabled && handleSelectOption(option.value)}
          >
            <Typography component="span">{option.label}</Typography>
            <CheckIconStyled isSelected={option.value === value} />
          </SelectOption>
        ))}
      </SelectDropdown>
    </SelectContainer>
  );
};

export default CustomSelect;

// Styled Components

const SelectContainer = styled(Box)(({ theme }) => ({
  position: 'relative',
  width: '100%',
}));

const SelectTrigger = styled('button', {
  shouldForwardProp: (prop) => prop !== 'isOpen',
})<{ isOpen?: boolean }>(({ theme, isOpen }) => ({
  width: '100%',
  padding: theme.spacing(1.5, 5, 1.5, 2),
  border: `1px solid ${isOpen ? theme.palette.primary[500] : theme.palette.grey[300]}`,
  borderRadius: theme.spacing(1), // --radius-md
  ...theme.typography.body1, // theme.typographyを使用（16px）
  color: theme.palette.grey[900],
  backgroundColor: 'white',
  cursor: 'pointer',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  position: 'relative',
  height: 48, // --input-height-lg
  fontFamily: theme.typography.fontFamily,
  textAlign: 'left',
  boxShadow: isOpen ? '0 0 0 3px rgba(59, 130, 246, 0.1)' : 'none',
  '&:hover': {
    borderColor: theme.palette.grey[400],
    backgroundColor: theme.palette.grey[50],
  },
  '&:focus': {
    outline: 'none',
    borderColor: theme.palette.primary[500],
    boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
  },
}));

const ArrowIcon = styled(KeyboardArrowDownIcon, {
  shouldForwardProp: (prop) => prop !== 'isOpen',
})<{ isOpen?: boolean }>(({ theme, isOpen }) => ({
  position: 'absolute',
  right: theme.spacing(1.5),
  width: 20,
  height: 20,
  transition: 'transform 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
  pointerEvents: 'none',
}));

const SelectDropdown = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isOpen',
})<{ isOpen?: boolean }>(({ theme, isOpen }) => ({
  position: 'absolute',
  bottom: 'calc(100% + 4px)', // ドロップダウンを上に表示
  left: 0,
  right: 0,
  backgroundColor: 'white',
  border: `1px solid ${theme.palette.grey[200]}`,
  borderRadius: theme.spacing(1.5), // --radius-lg
  boxShadow:
    '0 10px 15px -3px rgba(59, 130, 246, 0.1), 0 4px 6px -4px rgba(59, 130, 246, 0.1)', // --shadow-lg
  overflow: 'hidden',
  maxHeight: 300,
  overflowY: 'auto',
  zIndex: 1000,
  opacity: isOpen ? 1 : 0,
  visibility: isOpen ? 'visible' : 'hidden',
  transform: isOpen ? 'translateY(0)' : 'translateY(8px)', // 上方向のアニメーション
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
}));

const SelectOption = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isSelected' && prop !== 'isDisabled',
})<{ isSelected?: boolean; isDisabled?: boolean }>(
  ({ theme, isSelected, isDisabled }) => ({
    padding: theme.spacing(1.5, 2),
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    transition: 'background-color 150ms cubic-bezier(0.4, 0, 0.2, 1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.typography.body1, // theme.typographyを使用（16px）
    color: theme.palette.grey[900],
    backgroundColor: isSelected ? theme.palette.primary[100] : 'transparent',
    fontWeight: isSelected ? 500 : 400,
    opacity: isDisabled ? 0.5 : 1,
    pointerEvents: isDisabled ? 'none' : 'auto',
    '&:hover': {
      backgroundColor: isSelected
        ? theme.palette.primary[100]
        : theme.palette.primary[50],
    },
  })
);

const CheckIconStyled = styled(CheckIcon, {
  shouldForwardProp: (prop) => prop !== 'isSelected',
})<{ isSelected?: boolean }>(({ theme, isSelected }) => ({
  width: 16,
  height: 16,
  color: theme.palette.primary[600],
  opacity: isSelected ? 1 : 0,
  transition: 'opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)',
}));

const SelectLabel = styled('span')(({ theme }) => ({
  fontSize: '12px',
  fontWeight: 600,
  color: theme.palette.grey[600],
  marginRight: theme.spacing(1),
  whiteSpace: 'nowrap',
}));

const DisplayValueText = styled('span', {
  shouldForwardProp: (prop) => prop !== 'hasLabel',
})<{ hasLabel?: boolean }>(({ hasLabel }) => ({
  flex: 1,
  textAlign: 'left',
  ...(hasLabel && {
    marginLeft: '4px',
  }),
}));
