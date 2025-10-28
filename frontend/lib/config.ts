/**
 * アプリケーション設定の一元管理
 * 環境変数を型安全に管理し、デフォルト値を提供
 */

export const config = {
  /**
   * バックエンドAPIのベースURL
   * 本番環境では環境変数で上書き
   */
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000',

  /**
   * バックエンドAPIのベースURL（非公開用、SSR専用）
   * NEXT_PUBLIC_BACKEND_URL と NEXT_PUBLIC_API_URL の両方に対応
   */
  backendUrl:
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:8000',

  /**
   * 実行環境（development / production / test）
   */
  environment: process.env.NODE_ENV || 'development',

  /**
   * NextAuth.js設定
   */
  nextAuth: {
    secret: process.env.NEXTAUTH_SECRET || 'dev-secret-key-12345',
    url: process.env.NEXTAUTH_URL || 'http://localhost:3000',
  },

  /**
   * Google OAuth設定
   */
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  },
} as const;

/**
 * 開発環境かどうかを判定
 */
export const isDevelopment = config.environment === 'development';

/**
 * 本番環境かどうかを判定
 */
export const isProduction = config.environment === 'production';
