'use client';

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
  label?: string;
  disabled?: boolean; // 全体のdisabled制御
}

/**
 * カスタムセレクトコンポーネント
 */
const CustomSelect = ({
  options,
  value,
  onChange,
  placeholder = '選択してください',
  label,
  disabled = false,
}: CustomSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<'bottom' | 'top'>(
    'bottom'
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);
  const displayValue = selectedOption?.label || placeholder;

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

  // リサイズ時にドロップダウンを閉じる
  useEffect(() => {
    const handleResize = () => {
      if (isOpen) setIsOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen]);

  // ドロップダウンの最適な表示位置を計算
  const calculateDropdownPosition = (): 'top' | 'bottom' => {
    if (!containerRef.current) return 'bottom';

    const rect = containerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;
    const dropdownHeight = Math.min(300, options.length * 48);

    if (spaceBelow >= dropdownHeight + 8) {
      return 'bottom';
    }
    if (spaceAbove >= dropdownHeight + 8) {
      return 'top';
    }
    return spaceBelow > spaceAbove ? 'bottom' : 'top';
  };

  // ドロップダウン位置判定とトグル
  const handleToggleDropdown = () => {
    if (disabled) return; // disabledの場合は何もしない
    if (!isOpen) {
      setDropdownPosition(calculateDropdownPosition());
    }
    setIsOpen(!isOpen);
  };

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
        disabled={disabled}
        onClick={handleToggleDropdown}
      >
        {label && <SelectLabel>{label}</SelectLabel>}
        <DisplayValueText hasLabel={!!label}>{displayValue}</DisplayValueText>
        <ArrowIcon isOpen={isOpen} />
      </SelectTrigger>

      <SelectDropdown isOpen={isOpen} dropdownPos={dropdownPosition}>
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

const SelectContainer = styled(Box)(() => ({
  position: 'relative',
  width: '100%',
}));

const SelectTrigger = styled('button', {
  shouldForwardProp: (prop) => prop !== 'isOpen' && prop !== 'disabled',
})<{ isOpen?: boolean; disabled?: boolean }>(({ theme, isOpen, disabled }) => ({
  width: '100%',
  padding: theme.spacing(1, 5, 1, 2),
  border: `1px solid ${isOpen ? theme.palette.primary[500] : theme.palette.grey[300]}`,
  borderRadius: theme.spacing(1), // --radius-md
  ...theme.typography.body2, // 14pxに統一
  fontWeight: 500,
  color: disabled ? theme.palette.grey[400] : theme.palette.grey[900],
  backgroundColor: disabled ? theme.palette.grey[50] : 'white',
  cursor: disabled ? 'not-allowed' : 'pointer',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  position: 'relative',
  height: '37px', // 37pxに統一
  fontFamily: theme.typography.fontFamily,
  textAlign: 'left',
  boxShadow: isOpen ? '0 0 0 3px rgba(59, 130, 246, 0.1)' : 'none',
  opacity: disabled ? 0.6 : 1,
  '&:hover': disabled
    ? {}
    : {
        borderColor: theme.palette.grey[400],
        backgroundColor: theme.palette.grey[50],
      },
  '&:focus': disabled
    ? {}
    : {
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
  shouldForwardProp: (prop) => prop !== 'isOpen' && prop !== 'dropdownPos',
})<{ isOpen?: boolean; dropdownPos?: 'bottom' | 'top' }>(
  ({ theme, isOpen, dropdownPos = 'bottom' }) => ({
    position: 'absolute',
    ...(dropdownPos === 'bottom'
      ? { top: 'calc(100% + 4px)' }
      : { bottom: 'calc(100% + 4px)' }),
    left: 0,
    width: '100%', // 親要素の幅に固定（レイアウト崩れ防止）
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
    transform: isOpen
      ? 'translateY(0)'
      : dropdownPos === 'bottom'
        ? 'translateY(-8px)'
        : 'translateY(8px)',
    transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  })
);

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
    gap: theme.spacing(1),
    ...theme.typography.body2, // 14pxに統一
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
    // テキストが長い場合は省略表示
    '& > span': {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      flex: 1,
      minWidth: 0,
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
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  minWidth: 0,
  ...(hasLabel && {
    marginLeft: '4px',
  }),
}));
