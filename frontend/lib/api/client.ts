/**
 * API クライアント設定
 *
 * バックエンドAPIとの通信に使用するAxiosインスタンスを提供します。
 */
import axios, { type AxiosError } from 'axios';

/**
 * baseURLの動的解決
 * - クライアントサイド: 相対パス '/api' でOK（ブラウザが自動的に完全URLに解決）
 * - サーバーサイド: 完全URL 'http://localhost:3000/api' が必要
 */
const getBaseURL = (): string => {
  // 環境変数が設定されている場合は優先使用
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }

  // サーバーサイド（NextAuth callbacks等）での実行を判定
  const isServer = typeof window === 'undefined';

  if (isServer) {
    // サーバーサイド: 完全URLが必要
    // 本番環境では NEXT_PUBLIC_SITE_URL 環境変数を使用
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    return `${siteUrl}/api`;
  }

  // クライアントサイド: 相対パスでOK
  return '/api';
};

const apiClient = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30秒
});

// デバッグログ（開発環境のみ）
if (process.env.NODE_ENV === 'development') {
  const isServer = typeof window === 'undefined';
  console.log(
    `[API Client] Initialized with baseURL: ${getBaseURL()} (${isServer ? 'Server' : 'Client'} side)`
  );
}

// レスポンスインターセプター（エラーハンドリング）
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // 開発環境でのみ詳細なエラーログを出力
    if (process.env.NODE_ENV === 'development') {
      console.error('[API Client Error]:', {
        message: error.message,
        code: error.code,
        response: error.response?.data,
        status: error.response?.status,
      });
    }

    // バックエンドが起動していない場合は情報ログ（オフライン対応）
    if (error.code === 'ECONNREFUSED') {
      console.info(
        'API Info: Backend server is not available. Operating in offline mode.'
      );
    }

    // エラーはそのまま再スローする（呼び出し元でToast表示を処理）
    // ここでToastを表示すると重複通知が発生する
    return Promise.reject(error);
  }
);

export default apiClient;
