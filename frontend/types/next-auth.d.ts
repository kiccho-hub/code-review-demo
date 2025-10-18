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
    accessTokenIssuedAt?: number;
  }
}
