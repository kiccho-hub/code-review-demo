'use client';

/**
 * レビュースタイル選択コンポーネント
 * レビューモード（バグ検出・改善提案）と解説モード（コードの動作説明）を切り替える
 */

import { ToggleButton, ToggleButtonGroup, styled } from '@mui/material';

interface ReviewStyleSelectorProps {
  value: 'review' | 'explain';
  onChange: (value: 'review' | 'explain') => void;
}

export const ReviewStyleSelector = ({
  value,
  onChange,
}: ReviewStyleSelectorProps) => {
  const handleChange = (
    _event: React.MouseEvent<HTMLElement>,
    newValue: 'review' | 'explain' | null
  ) => {
    // nullの場合は現在の値を維持（必ず1つは選択状態）
    if (newValue !== null) {
      onChange(newValue);
    }
  };

  return (
    <StyledToggleButtonGroup
      value={value}
      exclusive
      onChange={handleChange}
      aria-label="レビュースタイル選択"
    >
      <StyledToggleButton value="review" aria-label="レビューモード">
        レビューモード（バグ検出・改善提案）
      </StyledToggleButton>
      <StyledToggleButton value="explain" aria-label="解説モード">
        解説モード（コードの動作説明）
      </StyledToggleButton>
    </StyledToggleButtonGroup>
  );
};

const StyledToggleButtonGroup = styled(ToggleButtonGroup)(({ theme }) => ({
  width: '100%',
  display: 'flex',
  gap: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    gap: theme.spacing(1),
  },
}));

const StyledToggleButton = styled(ToggleButton)(({ theme }) => ({
  flex: 1,
  padding: theme.spacing(1.5, 3),
  fontSize: '16px',
  fontWeight: 500,
  textTransform: 'none',
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: theme.spacing(1),
  color: theme.palette.grey[700],
  backgroundColor: 'white',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    backgroundColor: theme.palette.grey[50],
    borderColor: theme.palette.primary[300],
  },
  '&.Mui-selected': {
    backgroundColor: theme.palette.primary[50],
    borderColor: theme.palette.primary[500],
    color: theme.palette.primary[700],
    fontWeight: 600,
    '&:hover': {
      backgroundColor: theme.palette.primary[100],
    },
  },
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1.5),
    fontSize: '14px',
  },
}));
