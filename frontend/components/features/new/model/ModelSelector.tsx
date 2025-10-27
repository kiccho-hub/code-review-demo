'use client';

import { CustomSelect, type SelectOption } from '@/components/features/shared';
import { MODEL_NAMES, type ModelName } from '@/lib/constants';
import { useDeviceType } from '@/lib/constants/breakpoints';

// 将来追加予定のモデル
const FUTURE_MODELS = [
  { value: 'claude3', label: 'Claude 3', status: 'coming-soon' },
  { value: 'gemini-pro', label: 'Gemini Pro', status: 'coming-soon' },
] as const;

interface ModelSelectorProps {
  isAuthenticated: boolean;
  hasApiKey?: boolean;
  isOnline?: boolean;
  selectedModel: ModelName;
  onModelChange: (model: ModelName) => void;
}

/**
 * モデル選択コンポーネント
 * 将来のモデル追加に対応したドロップダウン
 */
const ModelSelector = ({
  isAuthenticated,
  hasApiKey = false,
  isOnline = true,
  selectedModel,
  onModelChange,
}: ModelSelectorProps) => {
  const { isMobile } = useDeviceType();

  const canSelectGPT4o = isAuthenticated && hasApiKey && isOnline;

  // 利用可能なモデル + 将来のモデル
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
    // 将来のモデル（表示のみ、選択不可）
    ...FUTURE_MODELS.map((model) => ({
      value: model.value,
      label: `${model.label} (Coming Soon)`,
      disabled: true,
    })),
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
