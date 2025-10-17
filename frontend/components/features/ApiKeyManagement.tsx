'use client';

/**
 * APIキー管理セクション（設定ページ用）
 */

import { Delete, Edit, Key } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
  styled,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { deleteApiKey, getApiKeyStatus } from '@/lib/api/apiKeys';
import type { ApiKeyStatusResponse } from '@/types/apiKey';
import { ApiKeyForm } from './ApiKeyForm';

interface ApiKeyManagementProps {
  initialStatus: ApiKeyStatusResponse | null;
}

export const ApiKeyManagement = ({ initialStatus }: ApiKeyManagementProps) => {
  const [status, setStatus] = useState<ApiKeyStatusResponse | null>(
    initialStatus
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  /**
   * APIキー状態を読み込み
   */
  const loadApiKeyStatus = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await getApiKeyStatus();
      setStatus(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '状態取得に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * APIキー削除ハンドラー
   */
  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);

    try {
      await deleteApiKey();
      setShowDeleteDialog(false);
      await loadApiKeyStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : '削除に失敗しました');
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * 編集ダイアログを開く
   */
  const handleOpenEditDialog = () => {
    setShowEditDialog(true);
  };

  /**
   * 編集ダイアログを閉じる
   */
  const handleCloseEditDialog = () => {
    setShowEditDialog(false);
  };

  /**
   * 編集成功時のハンドラー
   */
  const handleEditSuccess = async () => {
    setShowEditDialog(false);
    await loadApiKeyStatus();
  };

  /**
   * 削除ダイアログを開く
   */
  const handleOpenDeleteDialog = () => {
    setShowDeleteDialog(true);
  };

  /**
   * 削除ダイアログを閉じる
   */
  const handleCloseDeleteDialog = () => {
    setShowDeleteDialog(false);
  };

  return (
    <Card>
      <CardContent>
        {/* ヘッダー */}
        <HeaderBox>
          <KeyIcon />
          <Typography variant="h6">OpenAI APIキー</Typography>
        </HeaderBox>

        {/* ローディング状態 */}
        {isLoading && (
          <LoadingBox>
            <CircularProgress />
          </LoadingBox>
        )}

        {/* エラー表示 */}
        {error && (
          <ErrorAlertWrapper>
            <Alert severity="error">{error}</Alert>
          </ErrorAlertWrapper>
        )}

        {/* APIキー未登録の場合 */}
        {!isLoading && status && !status.is_registered && (
          <Box>
            <InfoAlertWrapper>
              <Alert severity="info">
                APIキーが登録されていません。GPT-4oを使用するには、OpenAI
                APIキーを登録してください。
              </Alert>
            </InfoAlertWrapper>
            <Button
              variant="contained"
              startIcon={<Key />}
              onClick={handleOpenEditDialog}
            >
              APIキーを登録
            </Button>
          </Box>
        )}

        {/* APIキー登録済みの場合 */}
        {!isLoading && status && status.is_registered && (
          <Box>
            {/* 登録済みステータス */}
            <StatusBox>
              <StyledChip label="登録済み" color="success" size="small" />
              <Typography variant="body2" color="text.secondary">
                マスク済みキー: {status.masked_key}
              </Typography>
            </StatusBox>

            {/* アクションボタン */}
            <ActionButtonsBox>
              <Button
                variant="outlined"
                startIcon={<Edit />}
                onClick={handleOpenEditDialog}
              >
                更新
              </Button>
              <Button
                variant="outlined"
                color="error"
                startIcon={<Delete />}
                onClick={handleOpenDeleteDialog}
              >
                削除
              </Button>
            </ActionButtonsBox>

            {/* 注意事項 */}
            <WarningAlertWrapper>
              <Alert severity="warning">
                APIキーを削除すると、GPT-4oが使用できなくなります。
              </Alert>
            </WarningAlertWrapper>
          </Box>
        )}

        {/* 編集ダイアログ */}
        <Dialog
          open={showEditDialog}
          onClose={handleCloseEditDialog}
          maxWidth="sm"
          fullWidth
        >
          <DialogContent>
            <ApiKeyForm
              onSubmit={async (apiKey: string) => {
                // TODO: Implement API key save logic
                console.log('Saving API key:', apiKey);
                await handleEditSuccess();
              }}
              onCancel={handleCloseEditDialog}
            />
          </DialogContent>
        </Dialog>

        {/* 削除確認ダイアログ */}
        <Dialog
          open={showDeleteDialog}
          onClose={handleCloseDeleteDialog}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle>APIキーを削除しますか？</DialogTitle>
          <DialogContent>
            <Typography variant="body2">
              削除すると、GPT-4oが使用できなくなります。この操作は取り消せません。
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={handleCloseDeleteDialog}
              disabled={isDeleting}
              color="inherit"
            >
              キャンセル
            </Button>
            <Button
              onClick={handleDelete}
              disabled={isDeleting}
              color="error"
              variant="contained"
            >
              {isDeleting ? <CircularProgress size={24} /> : '削除'}
            </Button>
          </DialogActions>
        </Dialog>
      </CardContent>
    </Card>
  );
};

// Styled Components（メインコンポーネントの下に配置）

// ヘッダーボックス
const HeaderBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  marginBottom: theme.spacing(2),
}));

// キーアイコン
const KeyIcon = styled(Key)(({ theme }) => ({
  marginRight: theme.spacing(1),
  color: theme.palette.primary.main,
}));

// ローディングボックス
const LoadingBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'center',
  paddingTop: theme.spacing(3),
  paddingBottom: theme.spacing(3),
}));

// エラーアラートラッパー
const ErrorAlertWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

// 情報アラートラッパー
const InfoAlertWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

// ステータスボックス
const StatusBox = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

// Styled Chip
const StyledChip = styled(Chip)(({ theme }) => ({
  marginBottom: theme.spacing(1),
}));

// アクションボタンボックス
const ActionButtonsBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
}));

// 警告アラートラッパー
const WarningAlertWrapper = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(2),
}));
