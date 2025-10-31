'use client';

import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
  IconButton,
  InputAdornment,
  styled,
  TextField,
} from '@mui/material';
import CustomSelect, {
  type SelectOption,
} from '@/components/features/shared/CustomSelect';
import { TITLE_MAX_LENGTH } from '@/lib/constants';

interface SearchFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  modelFilter: string;
  onModelChange: (value: string) => void;
  languageFilter: string;
  onLanguageChange: (value: string) => void;
  disabled?: boolean; // Phase 13: オフライン時に無効化
}

/**
 * 検索・フィルターバーコンポーネント
 * タイトル検索、モデルフィルター、言語フィルターを提供
 * Phase 13: オフライン時は全て無効化
 */
const SearchFilterBar = ({
  searchQuery,
  onSearchChange,
  modelFilter,
  onModelChange,
  languageFilter,
  onLanguageChange,
  disabled = false,
}: SearchFilterBarProps) => {
  // モデルフィルターのオプション
  // ⚠️ 重要: valueはデータベースに保存されている値と完全一致する必要がある
  const modelOptions: SelectOption[] = [
    { value: 'all', label: 'すべてのモデル' },
    { value: 'TinySwallow-1.5B', label: 'TinySwallow-1.5B' },
    { value: 'GPT-4o', label: 'GPT-4o' },
  ];

  // 言語フィルターのオプション
  const languageOptions: SelectOption[] = [
    { value: 'all', label: 'すべての言語' },
    { value: 'javascript', label: 'JavaScript' },
    { value: 'python', label: 'Python' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'java', label: 'Java' },
    { value: 'go', label: 'Go' },
  ];

  return (
    <SearchFilterContainer>
      {/* 検索ボックス */}
      <SearchBox>
        <SearchInput
          type="text"
          placeholder="タイトルで検索..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          inputProps={{ maxLength: TITLE_MAX_LENGTH }}
          disabled={disabled}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIconStyled />
              </InputAdornment>
            ),
            endAdornment: searchQuery && (
              <InputAdornment position="end">
                <IconButton
                  onClick={() => onSearchChange('')}
                  edge="end"
                  size="small"
                  aria-label="検索クエリをクリア"
                  sx={{
                    padding: '4px',
                    '&:hover': {
                      backgroundColor: 'rgba(0, 0, 0, 0.04)',
                    },
                  }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          }}
          variant="outlined"
          size="small"
        />
      </SearchBox>

      {/* モデルフィルター */}
      <FilterSelect>
        <CustomSelect
          options={modelOptions}
          value={modelFilter}
          onChange={onModelChange}
          disabled={disabled}
        />
      </FilterSelect>

      {/* 言語フィルター */}
      <FilterSelect>
        <CustomSelect
          options={languageOptions}
          value={languageFilter}
          onChange={onLanguageChange}
          disabled={disabled}
        />
      </FilterSelect>
    </SearchFilterContainer>
  );
};

export default SearchFilterBar;

// Styled Components

const SearchFilterContainer = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: theme.spacing(2), // --radius-xl
  padding: theme.spacing(2, 2.5),
  boxShadow: theme.shadows[1], // --shadow-sm
  marginBottom: theme.spacing(4),
  display: 'flex',
  gap: theme.spacing(1.5),
  flexWrap: 'wrap',
  alignItems: 'center',

  [theme.breakpoints.down('md')]: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
}));

const SearchBox = styled(Box)(({ theme }) => ({
  flex: 1,
  minWidth: '250px',
  position: 'relative',

  [theme.breakpoints.down('md')]: {
    minWidth: '100%',
  },
}));

const SearchInput = styled(TextField)(({ theme }) => ({
  width: '100%',
  '& .MuiOutlinedInput-root': {
    height: '37px', // --input-height-md
    ...theme.typography.body2, // 14px
    transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
    '& fieldset': {
      borderColor: theme.palette.grey[300],
    },
    '&:hover fieldset': {
      borderColor: theme.palette.grey[400],
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.palette.primary[500],
      borderWidth: '1px',
    },
    '&.Mui-focused': {
      boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
    },
  },
  '& .MuiInputBase-input': {
    padding: theme.spacing(1, 2),
    ...theme.typography.body2, // 14px
  },
}));

const SearchIconStyled = styled(SearchIcon)(({ theme }) => ({
  color: theme.palette.grey[400],
  width: 20,
  height: 20,
}));

const FilterSelect = styled(Box)(({ theme }) => ({
  minWidth: '140px',

  [theme.breakpoints.down('md')]: {
    width: '100%',
  },
}));
