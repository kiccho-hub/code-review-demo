'use client';

import { styled } from '@mui/material';
import { useState } from 'react';

interface SearchFilterBarProps {
  onSearchChange: (value: string) => void;
  onModelChange: (value: string) => void;
  onLanguageChange: (value: string) => void;
  onPeriodChange: (value: string) => void;
}

const SearchFilterBar = ({
  onSearchChange,
  onModelChange,
  onLanguageChange,
  onPeriodChange,
}: SearchFilterBarProps) => {
  const [searchValue, setSearchValue] = useState('');
  const [modelValue, setModelValue] = useState('すべてのモデル');
  const [languageValue, setLanguageValue] = useState('すべての言語');
  const [periodValue, setPeriodValue] = useState('すべての期間');

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    onSearchChange(value);
  };

  return (
    <Container data-testid="search-filter-bar">
      {/* 検索ボックス */}
      <SearchBox>
        <SearchIcon>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
              clipRule="evenodd"
            />
          </svg>
        </SearchIcon>
        <SearchInput
          type="text"
          placeholder="タイトルで検索..."
          aria-label="履歴を検索"
          value={searchValue}
          onChange={handleSearchChange}
        />
      </SearchBox>

      {/* モデルフィルター */}
      <FilterSelect
        value={modelValue}
        onChange={(value) => {
          setModelValue(value);
          onModelChange(value);
        }}
        options={[
          { value: 'all', label: 'すべてのモデル' },
          { value: 'tinyswallow', label: 'TinySwallow-1.5B' },
          { value: 'gpt4o', label: 'GPT-4o' },
        ]}
      />

      {/* 言語フィルター */}
      <FilterSelect
        value={languageValue}
        onChange={(value) => {
          setLanguageValue(value);
          onLanguageChange(value);
        }}
        options={[
          { value: 'all', label: 'すべての言語' },
          { value: 'javascript', label: 'JavaScript' },
          { value: 'python', label: 'Python' },
          { value: 'typescript', label: 'TypeScript' },
          { value: 'java', label: 'Java' },
          { value: 'go', label: 'Go' },
        ]}
      />

      {/* 期間フィルター */}
      <FilterSelect
        value={periodValue}
        onChange={(value) => {
          setPeriodValue(value);
          onPeriodChange(value);
        }}
        options={[
          { value: 'all', label: 'すべての期間' },
          { value: 'today', label: '今日' },
          { value: 'week', label: '今週' },
          { value: 'month', label: '今月' },
        ]}
      />
    </Container>
  );
};

export default SearchFilterBar;

// フィルター選択コンポーネント
interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}

const FilterSelect = ({ value, onChange, options }: FilterSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (optionValue: string, optionLabel: string) => {
    onChange(optionLabel);
    setIsOpen(false);
  };

  return (
    <CustomSelect isOpen={isOpen}>
      <SelectTrigger
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onBlur={() => setTimeout(() => setIsOpen(false), 200)}
      >
        <SelectValue>{value}</SelectValue>
        <SelectArrow>
          <svg viewBox="0 0 12 8" fill="none">
            <path
              d="M1 1.5L6 6.5L11 1.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </SelectArrow>
      </SelectTrigger>
      <SelectDropdown>
        {options.map((option) => (
          <SelectOption
            key={option.value}
            isSelected={value === option.label}
            onClick={() => handleSelect(option.value, option.label)}
          >
            <span>{option.label}</span>
            <CheckIcon>
              <svg viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </CheckIcon>
          </SelectOption>
        ))}
      </SelectDropdown>
    </CustomSelect>
  );
};

// Styled Components

const Container = styled('div')(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: '16px',
  padding: theme.spacing(2, 2.5),
  boxShadow: theme.shadows[1],
  marginBottom: theme.spacing(3),
  display: 'flex',
  gap: theme.spacing(1.5),
  flexWrap: 'wrap',
  alignItems: 'center',

  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
}));

const SearchBox = styled('div')(({ theme }) => ({
  flex: 1,
  minWidth: '250px',
  position: 'relative',

  [theme.breakpoints.down('sm')]: {
    minWidth: '100%',
  },
}));

const SearchIcon = styled('div')(({ theme }) => ({
  position: 'absolute',
  left: theme.spacing(2),
  top: '50%',
  transform: 'translateY(-50%)',
  color: theme.palette.grey[400],
  pointerEvents: 'none',
  display: 'flex',
  alignItems: 'center',
}));

const SearchInput = styled('input')(({ theme }) => ({
  width: '100%',
  height: '40px',
  padding: `0 ${theme.spacing(2)} 0 ${theme.spacing(6)}`,
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: theme.shape.borderRadius,
  fontSize: '0.875rem',
  transition: 'all 0.2s ease',

  '&:focus': {
    outline: 'none',
    borderColor: theme.palette.primary.main,
    boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
  },
}));

const CustomSelect = styled('div', {
  shouldForwardProp: (prop) => prop !== 'isOpen',
})<{ isOpen: boolean }>(({ theme, isOpen }) => ({
  position: 'relative',
  minWidth: '140px',

  '& .select-dropdown': {
    opacity: isOpen ? 1 : 0,
    visibility: isOpen ? 'visible' : 'hidden',
    transform: isOpen ? 'translateY(0)' : 'translateY(-8px)',
  },

  '& .select-arrow': {
    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
  },

  [theme.breakpoints.down('sm')]: {
    width: '100%',
  },
}));

const SelectTrigger = styled('button')(({ theme }) => ({
  width: '100%',
  padding: `${theme.spacing(1)} ${theme.spacing(5)} ${theme.spacing(1)} ${theme.spacing(2)}`,
  border: `1px solid ${theme.palette.grey[300]}`,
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
  height: '40px',

  '&:hover': {
    borderColor: theme.palette.grey[400],
    backgroundColor: theme.palette.grey[50],
  },

  '&:focus': {
    outline: 'none',
    borderColor: theme.palette.primary.main,
    boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.1)',
  },
}));

const SelectValue = styled('span')({
  flex: 1,
  textAlign: 'left',
});

const SelectArrow = styled('div')(({ theme }) => ({
  position: 'absolute',
  right: theme.spacing(1.5),
  width: '12px',
  height: '12px',
  transition: 'transform 0.2s ease',
  pointerEvents: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

const SelectDropdown = styled('div')(({ theme }) => ({
  position: 'absolute',
  top: 'calc(100% + 4px)',
  left: 0,
  right: 0,
  backgroundColor: 'white',
  border: `1px solid ${theme.palette.grey[200]}`,
  borderRadius: '8px',
  boxShadow: theme.shadows[3],
  overflow: 'hidden',
  maxHeight: '300px',
  overflowY: 'auto',
  zIndex: 1000,
  transition: 'all 0.2s ease',
}));

const SelectOption = styled('div', {
  shouldForwardProp: (prop) => prop !== 'isSelected',
})<{ isSelected: boolean }>(({ theme, isSelected }) => ({
  padding: theme.spacing(1.5, 2),
  cursor: 'pointer',
  transition: 'background-color 0.2s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  fontSize: '0.875rem',
  color: theme.palette.text.primary,
  backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
  fontWeight: isSelected ? 500 : 400,

  '&:hover': {
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
  },
}));

const CheckIcon = styled('div')(({ theme }) => ({
  width: '16px',
  height: '16px',
  color: theme.palette.primary.main,
}));
