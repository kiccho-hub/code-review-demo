'use client';

/**
 * 環境設定セクション（Client Component）
 * デフォルト言語・モデル選択、保存・リセットボタン（MVP版は非活性）
 */

import CheckIcon from '@mui/icons-material/Check';
import { Box, styled, Typography } from '@mui/material';
import { useId, useState } from 'react';
import { CustomSelect, type SelectOption } from '@/components/features/shared';
import { Button } from '@/components/ui/Button';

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

const modelOptions: SelectOption[] = [
  { value: 'tinyswallow', label: 'TinySwallow-1.5B' },
  { value: 'gpt4o', label: 'GPT-4o' },
];

const PreferencesSection = () => {
  const sectionId = useId();
  const [defaultLanguage, setDefaultLanguage] = useState('auto');
  const [defaultModel, setDefaultModel] = useState('tinyswallow');

  const handleSave = () => {
    console.log('設定を保存:', { defaultLanguage, defaultModel });
    alert('MVP版では設定の保存機能は未実装です');
  };

  const handleReset = () => {
    setDefaultLanguage('auto');
    setDefaultModel('tinyswallow');
    console.log('設定をリセットしました');
  };

  return (
    <SectionContainer id={sectionId}>
      <SectionHeader>
        <Box>
          <SectionTitle>環境設定</SectionTitle>
          <SectionDescription>
            アプリケーションの動作をカスタマイズできます
          </SectionDescription>
        </Box>
      </SectionHeader>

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

      <ButtonGroup>
        <Button
          variant="contained"
          color="primary"
          startIcon={<CheckIcon />}
          onClick={handleSave}
          disabled
        >
          変更を保存
        </Button>
        <Button
          variant="outlined"
          color="primary"
          onClick={handleReset}
          disabled
        >
          リセット
        </Button>
      </ButtonGroup>
    </SectionContainer>
  );
};

export default PreferencesSection;

const SectionContainer = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: theme.spacing(2),
  padding: theme.spacing(6),
  boxShadow: '0 1px 3px 0 rgba(59, 130, 246, 0.1)',
  marginBottom: theme.spacing(6),
  [theme.breakpoints.down('sm')]: {
    padding: `${theme.spacing(3)} ${theme.spacing(2)}`, // 24px 16px
    marginBottom: theme.spacing(3), // モバイル: 48px → 24px
  },
}));

const SectionHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: theme.spacing(5),
  paddingBottom: theme.spacing(4),
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(3), // モバイル: 40px → 24px
    paddingBottom: theme.spacing(2), // モバイル: 32px → 16px
  },
}));

const HelpText = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.grey[500],
  marginTop: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    marginTop: theme.spacing(1), // モバイル: 16px → 8px
  },
}));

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

const SectionTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h3, // theme.typographyを使用（30px、fontWeight: 700）
  marginBottom: theme.spacing(2),
})) as typeof Typography;

const SectionDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.grey[600],
})) as typeof Typography;

const FieldWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(6),
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(3), // モバイル: 48px → 24px
  },
}));

const FieldLabel = styled(Typography)(({ theme }) => ({
  fontWeight: 500,
  marginBottom: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
})) as typeof Typography;
