'use client';

/**
 * APIキー登録・更新フォームコンポーネント
 * モックアップデザインに準拠したUI実装
 */

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import CheckIcon from '@mui/icons-material/Check';
import {
  Box,
  CircularProgress,
  Link,
  styled,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';

interface ApiKeyFormProps {
  /** フォーム送信時のコールバック */
  onSubmit: (apiKey: string) => Promise<void>;
  /** キャンセル時のコールバック */
  onCancel?: () => void;
}

export const ApiKeyForm = ({ onSubmit, onCancel }: ApiKeyFormProps) => {
  const [apiKey, setApiKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * APIキーのバリデーション
   */
  const validateApiKey = (key: string): boolean => {
    // OpenAI APIキーの基本的な形式チェック
    if (!key.startsWith('sk-')) {
      setError('APIキーは "sk-" で始まる必要があります');
      return false;
    }

    if (key.length < 20) {
      setError('APIキーが短すぎます');
      return false;
    }

    return true;
  };

  /**
   * フォーム送信ハンドラー
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // バリデーション
    if (!validateApiKey(apiKey)) {
      return;
    }

    setIsLoading(true);

    try {
      await onSubmit(apiKey);
      setApiKey('');
    } catch (err) {
      setError(err instanceof Error ? err.message : '処理に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FormContainer component="form" onSubmit={handleSubmit}>
      {/* APIキー入力フィールド */}
      <StyledTextField
        fullWidth
        type="password"
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        placeholder="sk-proj-..."
        disabled={isLoading}
        required
        autoComplete="off"
      />

      {/* ヘルプテキスト */}
      <HelpText>
        OpenAI APIキー（形式: sk-proj-...）を入力してください。
        <br />
        APIキーは
        <StyledLink
          href="https://platform.openai.com/api-keys"
          target="_blank"
          rel="noopener noreferrer"
        >
          OpenAI Platform
        </StyledLink>
        で取得できます。
      </HelpText>

      {/* エラーメッセージ */}
      {error && (
        <ErrorAlertWrapper>
          <Alert severity="error">{error}</Alert>
        </ErrorAlertWrapper>
      )}

      {/* アクションボタン */}
      <ButtonGroup>
        <Button
          type="submit"
          variant="contained"
          color="primary"
          disabled={isLoading || !apiKey}
          startIcon={
            isLoading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              <CheckIcon />
            )
          }
        >
          {isLoading ? '保存中...' : '保存'}
        </Button>

        {onCancel && (
          <Button
            type="button"
            variant="outlined"
            onClick={onCancel}
            disabled={isLoading}
          >
            キャンセル
          </Button>
        )}
      </ButtonGroup>
    </FormContainer>
  );
};

// Styled Components（メインコンポーネントの下に配置）

// フォームコンテナ
const FormContainer = styled(Box)(({ theme }) => ({
  width: '100%',
}));

// Styled TextField
const StyledTextField = styled(TextField)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  '& .MuiInputBase-root': {
    borderRadius: '8px',
    height: 48,
  },
}));

// ヘルプテキスト
const HelpText = styled(Typography)(({ theme }) => ({
  fontSize: '0.875rem', // --font-size-sm
  color: theme.palette.grey[500],
  marginTop: theme.spacing(2),
  lineHeight: 1.625,
}));

// Styled Link
const StyledLink = styled(Link)(({ theme }) => ({
  color: theme.palette.primary[600],
  textDecoration: 'underline',
  marginLeft: theme.spacing(0.5),
}));

// エラーアラートラッパー
const ErrorAlertWrapper = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(2),
}));

// ボタングループ
const ButtonGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(3),
  marginTop: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    width: '100%',
    '& button': {
      width: '100%',
      justifyContent: 'center',
    },
  },
}));
