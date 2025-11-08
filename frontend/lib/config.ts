/**
 * アプリケーション設定の一元管理
 * 環境変数を型安全に管理し、デフォルト値を提供
 */

export const config = {
  /**
   * バックエンドAPIのベースURL（サーバーサイド専用）
   * クライアントサイドには公開されない
   */
  backendUrl: process.env.BACKEND_API_URL || 'http://localhost:8000',

  /**
   * 実行環境（development / production / test）
   */
  environment: process.env.NEXT_PUBLIC_NODE_ENV || 'development',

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
