/**
 * Next.js Middleware - 認証ガード、CSRF対策、セキュリティヘッダー設定
 *
 * このミドルウェアは全てのリクエストに対して以下の処理を行います：
 * 1. 認証が必要なページへのアクセス制御
 * 2. CSRF（Cross-Site Request Forgery）トークンの検証
 * 3. セキュリティヘッダーの追加
 */

import { createCsrfMiddleware } from '@edge-csrf/nextjs';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

/**
 * CSRF保護ミドルウェアの初期化
 *
 * @edge-csrf/nextjs を使用して、APIルートとフォーム送信に対するCSRF保護を実装します。
 * トークンはHTTP-only Cookieに保存され、リクエストヘッダー（X-CSRF-Token）で検証されます。
 */
const csrfMiddleware = createCsrfMiddleware({
  cookie: {
    name: 'csrf-token', // __Host-プレフィックスを削除（Cloud Runでの問題回避）
    secure: process.env.NEXT_PUBLIC_NODE_ENV === 'production', // 本番環境ではHTTPSのみ
    sameSite: 'lax', // SameSite設定を明示的に追加
  },
  excludePathPrefixes: [
    '/api/auth', // NextAuthのルートをCSRF検証から除外
    '/api/backend-proxy', // バックエンドプロキシをCSRF検証から除外
  ],
});

/**
 * ミドルウェア本体
 *
 * 全てのリクエストに対して実行され、認証ガード、CSRF保護、セキュリティヘッダーを追加します。
 *
 * @param request - Next.jsリクエストオブジェクト
 * @returns レスポンスオブジェクト（ヘッダー付き）
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // 1. 認証ガード: 認証が必要なページへのアクセスをチェック
  const protectedPaths = ['/history', '/settings'];
  const isProtectedPath = protectedPaths.some((path) =>
    pathname.startsWith(path)
  );

  if (isProtectedPath) {
    // getToken()を使用して認証状態を確認
    // Cookie名を明示的に指定して正しくトークンを取得
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
      // 本番環境のCookie名を明示的に指定（__Secure-プレフィックス対応）
      cookieName:
        process.env.NEXT_PUBLIC_NODE_ENV === 'production'
          ? '__Secure-next-auth.session-token'
          : 'next-auth.session-token',
    });

    // トークンがない場合はログインページにリダイレクト
    if (!token) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      return NextResponse.redirect(url);
    }
  }

  // 2. CSRF保護
  // 開発環境ではCSRF検証をスキップ（ローカル開発の効率化）
  const skipCsrf = process.env.NEXT_PUBLIC_NODE_ENV === 'development';

  // GETリクエストはCSRF検証をスキップ（GETは状態変更を伴わないため）
  const isGetRequest = request.method === 'GET';

  let response: NextResponse;

  // CSRF保護を適用すべきか判定
  const shouldValidateCsrf = !skipCsrf && !isGetRequest;

  if (shouldValidateCsrf) {
    // CSRF保護を適用（POSTリクエスト等でトークンを検証）
    const csrfError = await csrfMiddleware(request);

    // CSRF検証エラーがあれば403を返す
    if (csrfError) {
      return csrfError;
    }
    response = NextResponse.next();
  } else {
    // CSRF検証をスキップする場合は、通常のレスポンスを返す
    response = NextResponse.next();
  }

  // 3. セキュリティヘッダーを追加
  // X-Frame-Options: クリックジャッキング攻撃を防止
  response.headers.set('X-Frame-Options', 'DENY');

  // X-Content-Type-Options: MIMEタイプスニッフィング攻撃を防止
  response.headers.set('X-Content-Type-Options', 'nosniff');

  // Referrer-Policy: リファラー情報の漏洩を最小化
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Permissions-Policy: ブラウザ機能の制限（カメラ、マイク等を無効化）
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );

  // X-XSS-Protection: 古いブラウザのXSS保護機能を有効化（レガシー対応）
  response.headers.set('X-XSS-Protection', '1; mode=block');

  return response;
}

/**
 * ミドルウェア適用対象のパスを指定
 *
 * matcher:
 * - /api/* : 全てのAPIルートに適用（CSRF保護必須）
 * - /settings/* : 設定ページに適用（APIキー管理等）
 * - /_next/* は除外（Next.jsの内部リクエストはスキップ）
 */
export const config = {
  matcher: [
    '/api/:path*', // 全APIルート
    '/settings/:path*', // 設定ページ
    /*
     * 以下のパスは除外:
     * - _next/static (静的ファイル)
     * - _next/image (画像最適化)
     * - favicon.ico (ファビコン)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
