'use client';

import CheckIcon from '@mui/icons-material/Check';
import { Box, CircularProgress, styled, TextField } from '@mui/material';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';

interface ApiKeyFormProps {
  isOnline?: boolean;
  onSubmit: (apiKey: string) => Promise<void>;
  onCancel?: () => void;
}

/**
 * APIキー登録・更新フォームコンポーネント
 */
const ApiKeyForm = ({
  isOnline = true,
  onSubmit,
  onCancel,
}: ApiKeyFormProps) => {
  const [apiKey, setApiKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * APIキーのバリデーション
   */
  const validateApiKey = (key: string): boolean => {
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
    <FormContainer onSubmit={handleSubmit}>
      {/* APIキー入力フィールド */}
      <StyledTextField
        id="api-key-input"
        fullWidth
        type="password"
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        placeholder="sk-proj-..."
        disabled={isLoading || !isOnline}
        required
        autoComplete="off"
      />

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
          disabled={isLoading || !apiKey || !isOnline}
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
            disabled={isLoading || !isOnline}
          >
            キャンセル
          </Button>
        )}
      </ButtonGroup>
    </FormContainer>
  );
};

export default ApiKeyForm;

// Styled Components

const FormContainer = styled('form')(({ theme }) => ({
  width: '100%',
}));

const StyledTextField = styled(TextField)(({ theme }) => ({
  '& .MuiInputBase-root': {
    borderRadius: '8px',
    height: 48,
  },
}));

const ErrorAlertWrapper = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(2),
}));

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
