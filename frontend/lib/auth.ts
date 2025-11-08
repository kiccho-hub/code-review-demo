import type { NextAuthOptions } from "next-auth";
import type { JWT } from "next-auth/jwt";
import GoogleProvider from "next-auth/providers/google";
import { createUser, getUser } from "@/lib/api/users";
import { ROUTES } from "@/lib/constants";

/**
 * バックエンドでユーザーを作成または取得するヘルパー関数
 *
 * @param userId - 既存のユーザーID（任意）
 * @param email - ユーザーのメールアドレス
 * @param name - ユーザーの名前
 * @param image - ユーザーのプロフィール画像URL
 * @returns ユーザー情報
 */
async function getOrCreateBackendUser(
  userId: string | undefined,
  email: string,
  name: string,
  image: string | null | undefined,
) {
  let backendUser = null;

  // 既存のuserIdがあれば、まずDBから取得を試みる
  if (userId) {
    try {
      backendUser = await getUser(userId);
    } catch (error: unknown) {
      const err = error as { response?: { status?: number } };
      // 404エラー: ユーザーがDBから削除された（異常事態）
      if (err.response?.status === 404) {
        backendUser = null;
      } else {
        throw error;
      }
    }
  }

  // ユーザーが存在しない場合、新規作成
  if (!backendUser) {
    backendUser = await createUser({
      email,
      name,
      image,
    });
  }

  return backendUser;
}

/**
 * Google OAuth access tokenをリフレッシュする関数
 * アクセストークンの有効期限切れ時に新しいトークンを取得
 *
 * @param token - 現在のJWTトークン（refreshTokenを含む）
 * @returns 新しいアクセストークンを含む更新されたトークン、またはエラー情報
 */
async function refreshAccessToken(token: JWT): Promise<JWT> {
  try {
    // リフレッシュトークンがない場合はエラー
    if (!token.refreshToken) {
      console.error(
        "[AUTH ERROR] No refresh token available - offline access not granted",
      );
      throw new Error("No refresh token available");
    }

    // Google OAuth2のトークンリフレッシュエンドポイント
    const url = new URL("https://oauth2.googleapis.com/token");
    url.searchParams.append("client_id", process.env.GOOGLE_CLIENT_ID || "");
    url.searchParams.append(
      "client_secret",
      process.env.GOOGLE_CLIENT_SECRET || "",
    );
    url.searchParams.append("grant_type", "refresh_token");
    url.searchParams.append("refresh_token", token.refreshToken as string);

    const response = await fetch(url.toString(), {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      method: "POST",
    });

    const refreshedTokens = await response.json();

    if (!response.ok) {
      // セキュリティ: トークンエラー詳細は本番環境でログ出力しない
      console.error(
        "[AUTH ERROR] Token refresh failed - re-authentication required",
      );
      throw new Error("Token refresh failed");
    }

    // 新しいアクセストークンと有効期限を返す
    // refreshTokenは通常変更されないが、念のため新しい値があれば更新
    return {
      ...token,
      accessToken: refreshedTokens.access_token,
      accessTokenExpires: Date.now() + refreshedTokens.expires_in * 1000,
      refreshToken: refreshedTokens.refresh_token ?? token.refreshToken,
    };
  } catch (error) {
    console.error("[AUTH ERROR] Token refresh failed - session will expire");

    // エラー状態をトークンに保存
    // セッションコールバックでこのエラーを検出し、再認証を促す
    return {
      ...token,
      error: "RefreshAccessTokenError",
    };
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      // 重要: offline accessを有効化してリフレッシュトークンを取得
      authorization: {
        params: {
          access_type: "offline", // リフレッシュトークンを取得
          prompt: "consent", // 毎回同意画面を表示（リフレッシュトークン再発行のため）
        },
      },
    }),
  ],

  // JWTシークレット: 本番環境では32文字以上のランダム文字列を使用すること
  // 開発環境ではフォールバック値を使用（セキュリティ警告あり）
  secret: process.env.NEXTAUTH_SECRET || "dev-secret-key-12345",

  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7日間（リフレッシュトークン有効期限）
  },

  // JWT設定: NextAuth.jsのデフォルト（JWE）を使用
  // - Cookie保存: JWE形式（暗号化）でセキュア
  // - API通信: フロントエンドプロキシが JWE → JWT 変換してバックエンドに送信
  // jwt: デフォルト設定を使用（encode/decodeをカスタマイズしない）

  callbacks: {
    async jwt({ token, user, account }) {
      // 初回ログイン時: Google OAuthから返されたトークンとユーザー情報を保存
      if (account && user) {
        token.email = user.email;
        token.name = user.name;
        token.image = user.image;

        // Google OAuth2から返されたアクセストークンとリフレッシュトークンを保存
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        // expires_atは秒単位なのでミリ秒に変換
        token.accessTokenExpires = account.expires_at
          ? account.expires_at * 1000
          : Date.now() + 3600 * 1000; // デフォルト1時間

        // リフレッシュトークンが取得できなかった場合の処理はエラーハンドリングで対応

        // バックエンドでユーザーを作成または取得
        try {
          const backendUser = await getOrCreateBackendUser(
            token.userId as string | undefined,
            user.email ?? "",
            user.name ?? "",
            user.image,
          );

          // UUIDとAPIキー状態をトークンに保存
          token.userId = backendUser.id;
          token.hasApiKey = !!backendUser.openai_api_key_encrypted;
        } catch (error: unknown) {
          const err = error as {
            message: string;
            response?: { data?: unknown; status?: number };
            code?: string;
          };
          console.error("[AUTH ERROR] Failed during user registration:", {
            error: err.message,
            status: err.response?.status,
            code: err.code,
          });

          token.error = "AuthenticationFailed";
          return token;
        }

        return token;
      }

      // 既存のセッション: アクセストークンの有効期限をチェック
      // アクセストークンがまだ有効な場合は、そのまま返す
      if (Date.now() < (token.accessTokenExpires as number)) {
        return token;
      }

      // アクセストークンが期限切れの場合、リフレッシュトークンで新しいトークンを取得
      return refreshAccessToken(token);
    },

    async session({ session, token }) {
      // トークンにemailが存在しない場合は未認証ユーザー（ゲスト）
      // emailが存在しない = OAuth認証が完了していない状態
      if (!token.email) {
        // ゲストユーザーの場合は静かにnullを返す（エラーログなし）
        // biome-ignore lint/suspicious/noExplicitAny: NextAuth.js requires returning null for guest users
        return null as any;
      }

      // エラーがある場合はセッションを無効化（認証済みユーザーのみ）
      if (token.error) {
        console.error(
          "[AUTH ERROR] Session creation failed due to token error:",
          token.error,
        );

        // リフレッシュトークンエラーの場合は特別に処理
        if (token.error === "RefreshAccessTokenError") {
          console.error(
            "[AUTH] Refresh token failed - session expired, forcing re-authentication",
          );
        }

        // nullを返すとセッションが作成されず、ユーザーはログインページにリダイレクトされる
        // biome-ignore lint/suspicious/noExplicitAny: NextAuth.js requires returning null to invalidate session
        return null as any;
      }

      // token.userIdが存在しない場合はフォールバック処理
      // （本来は jwt コールバックで設定されるはずだが、何らかの理由で設定されなかった場合）

      // セッションオブジェクトにユーザー情報を追加
      if (session.user) {
        session.user.id = (token.userId as string) || ""; // UUIDがない場合は空文字
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        session.user.image = token.image as string;
        session.user.hasApiKey = (token.hasApiKey as boolean) || false; // APIキー登録状態
      }

      // アクセストークンをセッションに追加（存在する場合のみ）
      if (token.accessToken) {
        session.accessToken = token.accessToken as string;
      }
      session.error = token.error as string | undefined;

      // NextAuth.jsが自動的にJWTトークンをHTTP-only Cookieに保存
      // バックエンドはCookieから直接トークンを読み取る（Authorization Bearerヘッダー不要）

      return session;
    },

    async signIn({ user, account }) {
      try {
        // Google OAuthの基本検証
        if (!user.email) {
          console.error("[AUTH ERROR] No email provided from OAuth");
          return false;
        }

        // アカウントタイプの検証（Google OAuth専用）
        if (account?.provider !== "google") {
          console.error("[AUTH ERROR] Invalid provider");
          return false;
        }

        return true;
      } catch (error) {
        console.error("[AUTH ERROR] Sign-in callback failed");
        return false;
      }
    },

    async redirect({ url, baseUrl }) {
      // ログイン成功時は /new ページにリダイレクト
      if (url === baseUrl || url === `${baseUrl}/`) {
        return `${baseUrl}${ROUTES.NEW}`;
      }

      // 相対URL
      if (url.startsWith("/")) {
        return `${baseUrl}${url}`;
      }

      // 同じオリジン
      if (new URL(url).origin === baseUrl) {
        return url;
      }

      // 外部URLの場合はベースURLの /new にリダイレクト
      return `${baseUrl}${ROUTES.NEW}`;
    },
  },

  pages: {
    signIn: ROUTES.LOGIN,
  },

  // Cookie設定（開発・本番両対応）
  // - 開発環境: next-auth.session-token（HTTPのみ、secure=false）
  // - 本番環境: __Secure-next-auth.session-token（HTTPS必須、secure=true）
  // useSecureCookiesを明示的に設定してプレフィックスを強制
  // NEXT_PUBLIC_NODE_ENVで判定（ビルド時に埋め込まれ、確実に反映される）
  useSecureCookies: process.env.NEXT_PUBLIC_NODE_ENV === "production",

  cookies: {
    sessionToken: {
      name:
        process.env.NEXT_PUBLIC_NODE_ENV === "production"
          ? "__Secure-next-auth.session-token"
          : "next-auth.session-token",
      options: {
        httpOnly: true, // XSS対策: JavaScriptからアクセス不可
        sameSite: "lax", // CSRF対策: クロスサイトリクエストを制限
        path: "/",
        secure: process.env.NEXT_PUBLIC_NODE_ENV === "production", // HTTPS必須（本番のみ）
      },
    },
  },

  // デバッグモード: 無効化（ログ出力を最小化）
  debug: false,
};
