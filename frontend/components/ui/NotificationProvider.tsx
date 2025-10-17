/**
 * 通知プロバイダーコンポーネント
 *
 * notistack（Material-UI Snackbar拡張）を使用して、
 * アプリケーション全体で統一された通知機能を提供します。
 *
 * 使用例:
 * ```typescript
 * <NotificationProvider>
 *   <App />
 * </NotificationProvider>
 * ```
 */

'use client';

import React from 'react';
import { SnackbarProvider, type SnackbarProviderProps } from 'notistack';
import { IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

/**
 * NotificationProviderのプロパティ
 */
interface NotificationProviderProps {
  /** 子コンポーネント */
  children: React.ReactNode;
}

/**
 * 通知プロバイダーコンポーネント
 *
 * Snackbar通知の設定を一元管理します。
 */
export const NotificationProvider: React.FC<NotificationProviderProps> = ({
  children,
}) => {
  const notistackRef = React.createRef<SnackbarProvider>();

  /**
   * 通知を閉じるハンドラー
   *
   * @param key - 通知のキー
   */
  const onClickDismiss = (key: string | number) => () => {
    notistackRef.current?.closeSnackbar(key);
  };

  return (
    <SnackbarProvider
      ref={notistackRef}
      maxSnack={3} // 同時に表示する最大通知数
      anchorOrigin={{
        vertical: 'top',
        horizontal: 'right',
      }}
      preventDuplicate // 重複通知を防ぐ
      autoHideDuration={5000} // 自動非表示までの時間（5秒）
      action={(key) => (
        <IconButton
          size="small"
          color="inherit"
          onClick={onClickDismiss(key)}
          aria-label="閉じる"
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      )}
      // バリアント別のアイコン設定
      iconVariant={{
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️',
      }}
    >
      {children}
    </SnackbarProvider>
  );
};
