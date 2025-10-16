'use client';

/**
 * APIキー管理セクション（設定ページ用）
 */

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  CircularProgress,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { Key, Edit, Delete } from '@mui/icons-material';
import { getApiKeyStatus, deleteApiKey } from '@/lib/api/apiKeys';
import { ApiKeyForm } from './ApiKeyForm';
import type { ApiKeyStatusResponse } from '@/types/apiKey';

export const ApiKeyManagement = () => {
  const [status, setStatus] = useState<ApiKeyStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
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
   * 初回読み込み
   */
  useEffect(() => {
    loadApiKeyStatus();
  }, []);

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
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Key sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="h6">OpenAI APIキー</Typography>
        </Box>

        {/* ローディング状態 */}
        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress />
          </Box>
        )}

        {/* エラー表示 */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* APIキー未登録の場合 */}
        {!isLoading && status && !status.is_registered && (
          <Box>
            <Alert severity="info" sx={{ mb: 2 }}>
              APIキーが登録されていません。GPT-4oを使用するには、OpenAI
              APIキーを登録してください。
            </Alert>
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
            <Box sx={{ mb: 2 }}>
              <Chip
                label="登録済み"
                color="success"
                size="small"
                sx={{ mb: 1 }}
              />
              <Typography variant="body2" color="text.secondary">
                マスク済みキー: {status.masked_key}
              </Typography>
            </Box>

            {/* アクションボタン */}
            <Box sx={{ display: 'flex', gap: 2 }}>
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
            </Box>

            {/* 注意事項 */}
            <Alert severity="warning" sx={{ mt: 2 }}>
              APIキーを削除すると、GPT-4oが使用できなくなります。
            </Alert>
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
              isEditMode={status?.is_registered || false}
              onSuccess={handleEditSuccess}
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
