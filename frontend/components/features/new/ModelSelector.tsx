'use client';

/**
 * モデル選択コンポーネント
 * TinySwallow-1.5BとGPT-4oを切り替える
 * CustomSelectベースで実装し、GPT-4o無効時はロックアイコンを表示
 */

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
  // GPT-4oの利用可否判定（オフライン時は利用不可）
  const canSelectGPT4o = isAuthenticated && hasApiKey && isOnline;

  // モデル選択のオプション
  const options: SelectOption[] = [
    {
      value: MODEL_NAMES.TINYSWALLOW,
      label: '🐦 TinySwallow-1.5B',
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
      label="モデル"
      value={selectedModel}
      options={options}
      onChange={(newValue) => onModelChange(newValue as ModelName)}
    />
  );
};

export default ModelSelector;
