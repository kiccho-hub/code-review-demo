'use client';

/**
 * モデル選択コンポーネント
 * TinySwallow-1.5BとGPT-4oを切り替える
 * CustomSelectベースで実装し、GPT-4o無効時はロックアイコンを表示
 */

import { useMediaQuery, useTheme } from '@mui/material';
import { AVAILABLE_MODELS, MODEL_NAMES, type ModelName } from '@/lib/constants';
import { CustomSelect, type SelectOption } from '@/components/features/shared';

interface ModelSelectorProps {
  isAuthenticated: boolean;
  hasApiKey?: boolean;
  isOnline?: boolean;
  selectedModel: ModelName;
  onModelChange: (model: ModelName) => void;
}

const ModelSelector = ({
  isAuthenticated,
  hasApiKey = false,
  isOnline = true,
  selectedModel,
  onModelChange,
}: ModelSelectorProps) => {
  // モバイル判定（sm未満をモバイルとする）
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // GPT-4oの利用可否判定（オフライン時は利用不可）
  const canSelectGPT4o = isAuthenticated && hasApiKey && isOnline;

  // モデル選択のオプション（モバイルではラベルを短縮）
  const options: SelectOption[] = [
    {
      value: MODEL_NAMES.TINYSWALLOW,
      label: isMobile ? '🐦 TinySwallow' : '🐦 TinySwallow-1.5B',
      disabled: false,
    },
    {
      value: MODEL_NAMES.GPT4O,
      label: canSelectGPT4o ? '🤖 GPT-4o' : '🔒 GPT-4o',
      disabled: !canSelectGPT4o,
    },
  ];

  return (
    <CustomSelect
      value={selectedModel}
      options={options}
      onChange={(newValue) => onModelChange(newValue as ModelName)}
    />
  );
};

export default ModelSelector;
