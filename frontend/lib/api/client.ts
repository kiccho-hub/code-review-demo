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
  // サーバーサイド（NextAuth callbacks等）での実行を判定
  const isServer = typeof window === 'undefined';

  // サーバーサイド: 直接バックエンドを呼ぶ（OAuth user registration用）
  if (isServer && process.env.BACKEND_API_URL) {
    return process.env.BACKEND_API_URL;
  }

  // サーバーサイド: Next.js API routes経由
  if (isServer) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    return `${siteUrl}/api`;
  }

  // クライアントサイド: 常に相対パス（Next.js API routesを経由）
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
// if (process.env.NODE_ENV === 'development') {
//   const isServer = typeof window === 'undefined';
//   console.log(
//     `[API Client] Initialized with baseURL: ${getBaseURL()} (${isServer ? 'Server' : 'Client'} side)`
//   );
// }

// レスポンスインターセプター（エラーハンドリング）
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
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
