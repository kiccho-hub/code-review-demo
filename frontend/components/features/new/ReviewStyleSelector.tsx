'use client';

/**
 * レビュースタイル選択コンポーネント
 * コードレビューモードとコード解説モードを切り替える
 */

import { CustomSelect } from '@/components/features/shared';

interface ReviewStyleSelectorProps {
  value: 'review' | 'explain';
  onChange: (value: 'review' | 'explain') => void;
  disabled?: boolean;
}

export const ReviewStyleSelector = ({
  value,
  onChange,
  disabled = false,
}: ReviewStyleSelectorProps) => {
  const options = [
    { value: 'review', label: 'コードレビューモード' },
    { value: 'explain', label: 'コード解説モード' },
  ];

  return (
    <CustomSelect
      label="レビュースタイル"
      value={value}
      options={options}
      onChange={(newValue) => onChange(newValue as 'review' | 'explain')}
    />
  );
};
