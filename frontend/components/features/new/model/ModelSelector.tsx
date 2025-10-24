'use client';

import { useMediaQuery, useTheme } from '@mui/material';
import { CustomSelect, type SelectOption } from '@/components/features/shared';
import { MODEL_NAMES, type ModelName } from '@/lib/constants';

interface ModelSelectorProps {
  isAuthenticated: boolean;
  hasApiKey?: boolean;
  isOnline?: boolean;
  selectedModel: ModelName;
  onModelChange: (model: ModelName) => void;
}

/**
 * モデル選択コンポーネント
 */
const ModelSelector = ({
  isAuthenticated,
  hasApiKey = false,
  isOnline = true,
  selectedModel,
  onModelChange,
}: ModelSelectorProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const canSelectGPT4o = isAuthenticated && hasApiKey && isOnline;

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
