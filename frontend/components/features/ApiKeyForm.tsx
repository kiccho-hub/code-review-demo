'use client';

/**
 * APIキー登録・更新フォームコンポーネント
 */

import { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  InputAdornment,
  IconButton,
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { registerApiKey, updateApiKey } from '@/lib/api/apiKeys';

interface ApiKeyFormProps {
  /** 編集モード（true: 更新、false: 新規登録） */
  isEditMode?: boolean;
  /** 登録成功時のコールバック */
  onSuccess?: () => void;
  /** キャンセル時のコールバック */
  onCancel?: () => void;
}

export const ApiKeyForm = ({
  isEditMode = false,
  onSuccess,
  onCancel,
}: ApiKeyFormProps) => {
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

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
    setSuccess(false);

    // バリデーション
    if (!validateApiKey(apiKey)) {
      return;
    }

    setIsLoading(true);

    try {
      // 登録または更新
      if (isEditMode) {
        await updateApiKey(apiKey);
      } else {
        await registerApiKey(apiKey);
      }

      setSuccess(true);
      setApiKey('');

      // 成功コールバック
      if (onSuccess) {
        setTimeout(() => {
          onSuccess();
        }, 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '処理に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * APIキーの表示/非表示切り替え
   */
  const handleToggleShowApiKey = () => {
    setShowApiKey(!showApiKey);
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
      {/* タイトル */}
      <Typography variant="h6" sx={{ mb: 2 }}>
        {isEditMode ? 'APIキーを更新' : 'APIキーを登録'}
      </Typography>

      {/* 説明文 */}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        OpenAI
        APIキーを入力してください。キーは安全に保存され、GPT-4oの利用に使用されます。
      </Typography>

      {/* APIキー入力フィールド */}
      <TextField
        fullWidth
        label="OpenAI APIキー"
        type={showApiKey ? 'text' : 'password'}
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        placeholder="sk-..."
        disabled={isLoading}
        required
        sx={{ mb: 2 }}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label="APIキーの表示/非表示を切り替え"
                onClick={handleToggleShowApiKey}
                edge="end"
              >
                {showApiKey ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      {/* エラーメッセージ */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* 成功メッセージ */}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {isEditMode
            ? 'APIキーを更新しました'
            : 'APIキーを登録しました。GPT-4oが利用可能になります。'}
        </Alert>
      )}

      {/* アクションボタン */}
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button
          type="submit"
          variant="contained"
          disabled={isLoading || !apiKey}
          sx={{ flex: 1 }}
        >
          {isLoading ? (
            <CircularProgress size={24} color="inherit" />
          ) : isEditMode ? (
            '更新'
          ) : (
            '登録'
          )}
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
      </Box>

      {/* セキュリティ注記 */}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', mt: 2 }}
      >
        ⚠️ APIキーは暗号化されて保存されます。本番環境ではGoogle Cloud
        KMSによる暗号化が適用されます。
      </Typography>
    </Box>
  );
};
