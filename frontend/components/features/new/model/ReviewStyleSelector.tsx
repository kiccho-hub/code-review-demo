'use client';

import { useMediaQuery, useTheme } from '@mui/material';
import { CustomSelect } from '@/components/features/shared';

interface ReviewStyleSelectorProps {
  value: 'review' | 'explain';
  onChange: (value: 'review' | 'explain') => void;
  disabled?: boolean;
}

/**
 * レビュースタイル選択コンポーネント
 */
const ReviewStyleSelector = ({
  value,
  onChange,
  disabled = false,
}: ReviewStyleSelectorProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const options = [
    {
      value: 'review',
      label: isMobile ? 'コードレビュー' : 'コードレビューモード',
    },
    { value: 'explain', label: isMobile ? 'コード解説' : 'コード解説モード' },
  ];

  return (
    <CustomSelect
      value={value}
      options={options}
      onChange={(newValue) => onChange(newValue as 'review' | 'explain')}
    />
  );
};

export default ReviewStyleSelector;
