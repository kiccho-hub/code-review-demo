'use client';

/**
 * 環境設定セクション（Client Component）
 * デフォルト言語・モデル選択、保存・リセットボタン（MVP版は非活性）
 */

import { Button } from '@/components/ui/Button';
import CheckIcon from '@mui/icons-material/Check';
import { Box, styled, Typography } from '@mui/material';
import { useState } from 'react';
import { CustomSelect, type SelectOption } from './CustomSelect';

// セクションコンテナ
const SectionContainer = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: theme.spacing(2), // --radius-xl
  padding: theme.spacing(6),
  boxShadow: '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // --shadow-sm
  marginBottom: theme.spacing(6),
  [theme.breakpoints.down('sm')]: {
    padding: `${theme.spacing(3)} ${theme.spacing(2)}`,
  },
}));

// セクションヘッダー
const SectionHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: theme.spacing(5),
  paddingBottom: theme.spacing(4),
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
}));

// ヘルプテキスト
const HelpText = styled(Typography)(({ theme }) => ({
  fontSize: '0.875rem', // --font-size-sm
  color: theme.palette.grey[500],
  marginTop: theme.spacing(2),
  lineHeight: 1.625,
}));

// ボタングループ
const ButtonGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(3),
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    width: '100%',
    '& button': {
      width: '100%',
      justifyContent: 'center',
    },
  },
}));

// Styled Components（メインコンポーネントの下に配置）

// セクションタイトル
const SectionTitle = styled(Typography)(({ theme }) => ({
  fontSize: '1.5rem', // 24px（--font-size-2xl）
  fontWeight: 700,
  marginBottom: theme.spacing(2), // 16px
})) as typeof Typography;

// セクション説明文
const SectionDescription = styled(Typography)(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.grey[600],
  lineHeight: 1.625,
})) as typeof Typography;

// フィールドラッパー
const FieldWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(6),
}));

// フィールドラベル
const FieldLabel = styled(Typography)(({ theme }) => ({
  fontWeight: 500,
  marginBottom: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
})) as typeof Typography;

// 言語オプション
const languageOptions: SelectOption[] = [
  { value: 'auto', label: '自動検出' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'java', label: 'Java' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'cpp', label: 'C++' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'php', label: 'PHP' },
];

// モデルオプション
const modelOptions: SelectOption[] = [
  { value: 'tinyswallow', label: 'TinySwallow-1.5B' },
  { value: 'gpt4o', label: 'GPT-4o' },
];

export const PreferencesSection = () => {
  const [defaultLanguage, setDefaultLanguage] = useState('auto');
  const [defaultModel, setDefaultModel] = useState('tinyswallow');

  // 保存ボタンクリック時（MVP版では非活性）
  const handleSave = () => {
    console.log('設定を保存:', { defaultLanguage, defaultModel });
    // TODO: MVP版では機能未実装
    alert('MVP版では設定の保存機能は未実装です');
  };

  // リセットボタンクリック時（MVP版では非活性）
  const handleReset = () => {
    setDefaultLanguage('auto');
    setDefaultModel('tinyswallow');
    console.log('設定をリセットしました');
    // TODO: MVP版では機能未実装
  };

  return (
    <SectionContainer id="preferences">
      <SectionHeader>
        <Box>
          <SectionTitle>環境設定</SectionTitle>
          <SectionDescription>
            アプリケーションの動作をカスタマイズできます
          </SectionDescription>
        </Box>
      </SectionHeader>

      {/* デフォルト言語選択 */}
      <FieldWrapper>
        <FieldLabel>デフォルト言語</FieldLabel>
        <CustomSelect
          options={languageOptions}
          value={defaultLanguage}
          onChange={setDefaultLanguage}
          placeholder="言語を選択"
        />
        <HelpText>コードエディタのデフォルト言語を設定します</HelpText>
      </FieldWrapper>

      {/* デフォルトモデル選択 */}
      <FieldWrapper>
        <FieldLabel>デフォルトモデル</FieldLabel>
        <CustomSelect
          options={modelOptions}
          value={defaultModel}
          onChange={setDefaultModel}
          placeholder="モデルを選択"
        />
        <HelpText>レビュー実行時のデフォルトAIモデルを設定します</HelpText>
      </FieldWrapper>

      {/* ボタングループ（MVP版では非活性） */}
      <ButtonGroup>
        <Button
          variant="contained"
          color="primary"
          startIcon={<CheckIcon />}
          onClick={handleSave}
          disabled // MVP版では非活性
        >
          変更を保存
        </Button>
        <Button
          variant="outlined"
          color="primary"
          onClick={handleReset}
          disabled // MVP版では非活性
        >
          リセット
        </Button>
      </ButtonGroup>
    </SectionContainer>
  );
};
