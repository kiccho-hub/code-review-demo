import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { createUser, getUser } from '@/lib/api/users';
import { ROUTES } from '@/lib/constants';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
  ],

  // JWTシークレット: 本番環境では32文字以上のランダム文字列を使用すること
  // 開発環境ではフォールバック値を使用（セキュリティ警告あり）
  secret: process.env.NEXTAUTH_SECRET || 'dev-secret-key-12345',

  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7日間（リフレッシュトークン有効期限）
  },

  // JWT設定: NextAuth.jsのデフォルト（JWE）を使用
  // - Cookie保存: JWE形式（暗号化）でセキュア
  // - API通信: フロントエンドプロキシが JWE → JWT 変換してバックエンドに送信
  // jwt: デフォルト設定を使用（encode/decodeをカスタマイズしない）

  callbacks: {
    async jwt({ token, user, trigger }) {
      // 初回ログイン時のみ: ユーザー情報とアクセストークンの発行時刻を記録
      // userオブジェクトはGoogle OAuthから返されたユーザー情報（初回ログイン時のみ存在）
      if (user) {
        token.email = user.email;
        token.name = user.name;
        token.image = user.image;
        token.accessTokenIssuedAt = Math.floor(Date.now() / 1000);

        console.log(
          `[AUTH DEBUG] Initial login for user: ${user.email}, trigger: ${trigger}`
        );

        // バックエンドでユーザーを作成または取得
        try {
          let backendUser;

          // 既存のuserIdがあれば、まずDBから取得を試みる
          // （リフレッシュ時やブラウザ再起動時はuserIdが保持されている）
          if (token.userId) {
            console.log(
              `[AUTH DEBUG] Token already has userId: ${token.userId}, skipping user creation`
            );
            try {
              backendUser = await getUser(token.userId as string);
              console.log('[AUTH DEBUG] User found in DB:', backendUser.id);
            } catch (error: any) {
              // 404エラー: ユーザーがDBから削除された（異常事態）
              // この場合は新規作成を試みる
              if (error.response?.status === 404) {
                console.warn(
                  '[AUTH DEBUG] User not found in DB, recreating:',
                  token.userId
                );
                backendUser = null;
              } else {
                // その他のエラーは再スロー
                throw error;
              }
            }
          }

          // ユーザーが存在しない場合、新規作成
          if (!backendUser) {
            console.log(
              `[AUTH DEBUG] Creating new user for email: ${user.email}`
            );
            backendUser = await createUser({
              email: user.email ?? '',
              name: user.name ?? '',
              image: user.image,
            });
            console.log('[AUTH DEBUG] User created:', backendUser.id);
          }

          // UUIDとAPIキー状態をトークンに保存
          token.userId = backendUser.id;
          token.hasApiKey = !!backendUser.openai_api_key_encrypted; // APIキーが存在する場合はtrue

          // デバッグログ: APIキー判定状態を確認
          console.log('[AUTH DEBUG] backendUser:', backendUser);
          console.log(
            '[AUTH DEBUG] openai_api_key_encrypted:',
            backendUser.openai_api_key_encrypted
          );
          console.log('[AUTH DEBUG] hasApiKey:', token.hasApiKey);
        } catch (error) {
          console.error('[AUTH ERROR] Error during user registration:', error);
          // エラーをthrowしてログインを失敗させる
          throw error;
        }
      }

      // アクセストークンの自動リフレッシュ（1時間経過後）
      const accessTokenIssuedAt = (token.accessTokenIssuedAt as number) || 0;
      const now = Math.floor(Date.now() / 1000);
      const accessTokenMaxAge = 60 * 60; // 1時間（秒）

      if (now - accessTokenIssuedAt > accessTokenMaxAge) {
        token.accessTokenIssuedAt = now;
        console.log('Access token refreshed for user:', token.email);
      }

      return token;
    },

    async session({ session, token }) {
      // セッションオブジェクトにユーザー情報を追加
      if (session.user) {
        session.user.id = token.userId as string; // UUID
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        session.user.image = token.image as string;
        session.user.hasApiKey = token.hasApiKey as boolean; // APIキー登録状態
      }

      // NextAuth.jsが自動的にJWTトークンをHTTP-only Cookieに保存
      // バックエンドはCookieから直接トークンを読み取る（Authorization Bearerヘッダー不要）

      return session;
    },

    async signIn() {
      // サインイン時の追加検証（必要に応じて実装）
      // 現時点ではGoogle OAuthの検証に委ねる
      return true;
    },

    async redirect({ url, baseUrl }) {
      // ログイン後は /new ページにリダイレクト
      if (url.startsWith(baseUrl)) {
        return `${baseUrl}${ROUTES.NEW}`;
      }
      // 外部URLの場合はベースURLを返す
      return baseUrl;
    },
  },

  pages: {
    signIn: ROUTES.LOGIN,
    error: '/auth/error',
  },

  // Cookie設定（開発環境用）
  cookies: {
    sessionToken: {
      name: 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },

  debug: process.env.NODE_ENV === 'development',
};
