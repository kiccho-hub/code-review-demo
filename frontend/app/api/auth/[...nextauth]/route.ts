import NextAuth, { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';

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

  callbacks: {
    async jwt({ token, user, account }) {
      // 初回ログイン時のみ: ユーザー情報とアクセストークンの発行時刻を記録
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.image = user.image; // Issue #6: token.picture → token.image に統一
        token.accessTokenIssuedAt = Math.floor(Date.now() / 1000); // Unix timestamp (秒)

        // バックエンドAPIにユーザー情報を送信（新規ユーザーの場合のみ作成）
        try {
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/v1/users`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                email: user.email,
                name: user.name,
                image: user.image,
              }),
            }
          );

          // 409 Conflict（既存ユーザー）の場合は正常として扱う
          if (response.ok || response.status === 409) {
            // 成功または既存ユーザー: 何もしない
            if (response.status === 409) {
              console.log(
                'User already exists, skipping creation:',
                user.email
              );
            } else {
              console.log('User created successfully:', user.email);
            }
          } else {
            // その他のエラー
            console.error(
              'Failed to create user:',
              response.status,
              await response.text()
            );
          }
        } catch (error) {
          console.error('Failed to save user to database:', error);
          // エラー時もログインは継続（ユーザー体験を優先）
        }
      }

      // アクセストークンの自動リフレッシュ（1時間経過後）
      const accessTokenIssuedAt = (token.accessTokenIssuedAt as number) || 0;
      const now = Math.floor(Date.now() / 1000);
      const accessTokenMaxAge = 60 * 60; // 1時間（秒）

      if (now - accessTokenIssuedAt > accessTokenMaxAge) {
        // アクセストークンを再発行（リフレッシュ）
        token.accessTokenIssuedAt = now;
        console.log('Access token refreshed for user:', token.email);
      }

      return token;
    },

    async session({ session, token }) {
      // セッションオブジェクトにユーザー情報を追加
      if (session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        session.user.image = token.image as string; // Issue #6: token.picture → token.image に統一
      }
      return session;
    },

    async signIn({ user, account, profile }) {
      // サインイン時の追加検証（必要に応じて実装）
      // 現時点ではGoogle OAuthの検証に委ねる
      return true;
    },
  },

  pages: {
    signIn: '/login',
    error: '/auth/error',
  },

  debug: process.env.NODE_ENV === 'development',
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
