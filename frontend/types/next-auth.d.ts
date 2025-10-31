import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      image: string;
      hasApiKey?: boolean; // APIキー登録状態
    };
    accessToken?: string; // Google OAuth access token (for backend use)
    error?: string; // Error state (e.g., "RefreshAccessTokenError")
    // NextAuth.jsのJWTトークンはHTTP-only Cookieに自動保存される
    // フロントエンドから直接アクセス不可（セキュリティ向上）
  }

  interface User {
    id: string;
    email: string;
    name: string;
    image: string;
    hasApiKey?: boolean; // APIキー登録状態
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId?: string; // UUID
    email?: string;
    name?: string;
    image?: string;
    hasApiKey?: boolean; // APIキー登録状態
    accessToken?: string; // Google OAuth access token
    refreshToken?: string; // Google OAuth refresh token
    accessTokenExpires?: number; // Access token expiration timestamp (milliseconds)
    error?: string; // Error state (e.g., "RefreshAccessTokenError")
  }
}
