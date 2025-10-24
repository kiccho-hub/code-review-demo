/**
 * エラーハンドリングカスタムフック
 *
 * 全てのHTTPエラーとネットワークエラーを統一的に処理し、
 * ユーザーフレンドリーなエラーメッセージを表示します。
 *
 * 使用例:
 * ```typescript
 * const { handleError } = useErrorHandler();
 *
 * try {
 *   await apiCall();
 * } catch (error) {
 *   handleError(error);
 * }
 * ```
 */

import { useRouter } from 'next/navigation';
import { useSnackbar, type VariantType } from 'notistack';
import type React from 'react';
import { useCallback } from 'react';
import { ROUTES } from '@/lib/constants';

/**
 * エラーハンドラーのオプション
 */
interface ErrorHandlerOptions {
  /** Snackbar通知を表示するか（デフォルト: true） */
  showNotification?: boolean;

  /** エラー発生時のリダイレクト先URL */
  redirect?: string;

  /** エラー発生時の追加処理 */
  fallback?: () => void;
}

/**
 * APIエラーレスポンスの型定義
 */
interface ApiErrorResponse {
  response?: {
    status: number;
    data: {
      detail?: string;
      message?: string;
    };
    headers: Record<string, string>;
  };
  request?: unknown;
  message?: string;
}

/**
 * エラーハンドリングフック
 *
 * @returns handleError - エラーハンドラー関数
 */
export const useErrorHandler = () => {
  const { enqueueSnackbar, closeSnackbar } = useSnackbar();
  const router = useRouter();

  /**
   * Snackbar通知を表示するヘルパー関数
   */
  const showNotification = useCallback(
    (
      variant: VariantType,
      message: string,
      autoHideDuration: number | null = 5000,
      action?: (key: string | number) => React.ReactNode
    ) => {
      enqueueSnackbar(message, {
        variant,
        autoHideDuration,
        action,
      });
    },
    [enqueueSnackbar]
  );

  /**
   * エラーを処理してユーザーに通知
   *
   * @param error - エラーオブジェクト（AxiosErrorまたはError）
   * @param options - エラーハンドラーのオプション
   */
  const handleError = useCallback(
    (error: unknown, options: ErrorHandlerOptions = {}) => {
      console.error('Error caught:', error);

      const apiError = error as ApiErrorResponse;

      // HTTPステータスコードに基づく処理
      if (apiError.response) {
        const { status, data } = apiError.response;

        switch (status) {
          case 400:
            // バリデーションエラー
            showNotification(
              'warning',
              data.detail ||
                'リクエストが無効です。入力内容を確認してください。',
              5000
            );
            break;

          case 401:
            // 認証エラー
            showNotification(
              'error',
              'セッションが切れました。再度ログインしてください。',
              null,
              (key) => (
                <button
                  type="button"
                  onClick={() => {
                    router.push(ROUTES.LOGIN);
                    closeSnackbar(key);
                  }}
                >
                  ログイン画面へ
                </button>
              )
            );
            break;

          case 403:
            // 権限エラー
            showNotification(
              'error',
              data.detail || 'この操作を実行する権限がありません。'
            );
            if (options.redirect) {
              router.push(options.redirect);
            }
            break;

          case 429: {
            // レート制限エラー
            const retryAfter = Number.parseInt(
              apiError.response.headers['retry-after'] || '60',
              10
            );
            showNotification(
              'warning',
              `リクエスト制限に達しました。${retryAfter}秒後に再度お試しください。`,
              retryAfter * 1000,
              () => <span>⏱️ 待機中...</span>
            );
            break;
          }

          case 500:
          case 502:
          case 503:
            // サーバーエラー
            showNotification(
              'error',
              'サーバーエラーが発生しました。しばらく経ってから再試行してください。'
            );
            break;

          default:
            showNotification(
              'error',
              data.detail || '予期しないエラーが発生しました。'
            );
        }
      } else if (apiError.request) {
        // ネットワークエラー
        showNotification(
          'error',
          'ネットワークエラーが発生しました。接続を確認してください。',
          10000,
          (key) => (
            <button
              type="button"
              onClick={() => {
                window.location.reload();
                closeSnackbar(key);
              }}
            >
              再読み込み
            </button>
          )
        );
      } else {
        // その他のエラー
        const message = apiError.message || '予期しないエラーが発生しました。';
        showNotification('error', message);
      }

      // フォールバック処理の実行
      if (options.fallback) {
        options.fallback();
      }
    },
    [closeSnackbar, router, showNotification]
  );

  return { handleError };
};
