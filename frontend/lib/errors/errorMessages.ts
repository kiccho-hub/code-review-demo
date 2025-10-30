/**
 * HTTPステータスコード別エラーメッセージマッピング
 *
 * 7種類のHTTPステータスコードに対応した日本語エラーメッセージを提供します。
 */

export type ErrorSeverity = 'error' | 'warning' | 'info' | 'success';

export interface ErrorMessage {
  message: string;
  severity: ErrorSeverity;
}

/**
 * HTTPステータスコードから日本語エラーメッセージを取得
 *
 * @param statusCode HTTPステータスコード
 * @returns エラーメッセージとSeverity
 */
export const getErrorMessage = (statusCode: number): ErrorMessage => {
  const errorMessages: Record<number, ErrorMessage> = {
    401: {
      message: '認証が必要です。ログインしてください。',
      severity: 'error',
    },
    403: {
      message: 'この操作を実行する権限がありません。',
      severity: 'error',
    },
    400: {
      message: '入力内容に誤りがあります。もう一度お試しください。',
      severity: 'error',
    },
    429: {
      message:
        'リクエスト数が上限に達しました。しばらく待ってから再度お試しください。',
      severity: 'warning',
    },
    502: {
      message:
        'サーバーとの接続に失敗しました。しばらく待ってから再度お試しください。',
      severity: 'error',
    },
    504: {
      message:
        'サーバーの応答がタイムアウトしました。しばらく待ってから再度お試しください。',
      severity: 'error',
    },
    500: {
      message:
        'サーバーエラーが発生しました。しばらく待ってから再度お試しください。',
      severity: 'error',
    },
  };

  return (
    errorMessages[statusCode] || {
      message: '予期しないエラーが発生しました。もう一度お試しください。',
      severity: 'error',
    }
  );
};

/**
 * ネットワークエラー用メッセージ
 *
 * @returns ネットワークエラーメッセージ
 */
export const getNetworkErrorMessage = (): ErrorMessage => {
  return {
    message:
      'ネットワーク接続に問題があります。インターネット接続を確認してください。',
    severity: 'error',
  };
};

/**
 * タイムアウトエラー用メッセージ
 *
 * @returns タイムアウトエラーメッセージ
 */
export const getTimeoutErrorMessage = (): ErrorMessage => {
  return {
    message: '処理がタイムアウトしました。もう一度お試しください。',
    severity: 'error',
  };
};
