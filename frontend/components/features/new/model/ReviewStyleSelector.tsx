'use client';

/**
 * レビュースタイル選択コンポーネント
 * コードレビューモードとコード解説モードを切り替える
 */

import { useMediaQuery, useTheme } from '@mui/material';
import { CustomSelect } from '@/components/features/shared';

interface ReviewStyleSelectorProps {
  value: 'review' | 'explain';
  onChange: (value: 'review' | 'explain') => void;
  disabled?: boolean;
}

const ReviewStyleSelector = ({
  value,
  onChange,
  disabled = false,
}: ReviewStyleSelectorProps) => {
  // モバイル判定（sm未満をモバイルとする）
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // オプション（モバイルではラベルを短縮）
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
