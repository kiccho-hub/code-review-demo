'use client';

import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
  IconButton,
  InputAdornment,
  Stack,
  styled,
  TextField,
} from '@mui/material';
import CustomSelect, {
  type SelectOption,
} from '@/components/features/shared/CustomSelect';
import {
  BACKEND_MODEL_NAMES,
  LANGUAGE_OPTIONS,
  TITLE_MAX_LENGTH,
} from '@/lib/constants';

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
  // ⚠️ 重要: valueはバックエンド形式（tinyswallow, gpt-4o）を使用
  const modelOptions: SelectOption[] = [
    { value: 'all', label: 'すべて' },
    { value: BACKEND_MODEL_NAMES.TINYSWALLOW, label: 'TinySwallow' },
    { value: BACKEND_MODEL_NAMES.GPT4O, label: 'GPT-4o' },
  ];

  // 言語フィルターのオプション（constants.tsから取得 + 「すべて」を追加）
  const languageOptions: SelectOption[] = [
    { value: 'all', label: 'すべて' },
    ...LANGUAGE_OPTIONS,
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
      <Stack direction="row" spacing={1} width={{ xs: '100%', sm: 'auto' }}>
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
      </Stack>
    </SearchFilterContainer>
  );
};

export default SearchFilterBar;

// Styled Components

const SearchFilterContainer = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: theme.spacing(2),
  padding: theme.spacing(2, 2.5),
  boxShadow: theme.shadows[1], // --shadow-sm
  marginBottom: theme.spacing(4),
  display: 'flex',
  gap: theme.spacing(1.5),
  flexWrap: 'wrap',
  alignItems: 'center',

  [theme.breakpoints.down('md')]: {
    flexDirection: 'row',
    alignItems: 'center',
  },
}));

const SearchBox = styled(Box)(({ theme }) => ({
  flex: 1,
  minWidth: '250px',
  position: 'relative',

  [theme.breakpoints.down('sm')]: {
    minWidth: '100%',
  },
}));

const SearchInput = styled(TextField)(({ theme }) => ({
  width: '100%',
  '& .MuiOutlinedInput-root': {
    height: '37px',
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
  width: '140px',
  maxWidth: '140px', // 最大幅も固定

  // モバイル: 親幅いっぱいに広がる + 高さ37px
  [theme.breakpoints.down('sm')]: {
    width: '100%',
    maxWidth: '100%',
    minWidth: 0, // フレックスアイテムの最小幅制約を解除

    // CustomSelectの高さを37pxに調整
    '& > div': {
      height: '37px',
    },
  },
}));
