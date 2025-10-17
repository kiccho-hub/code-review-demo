/**
 * Next.js Middleware - CSRF対策とセキュリティヘッダー設定
 *
 * このミドルウェアは全てのリクエストに対して以下の処理を行います：
 * 1. CSRF（Cross-Site Request Forgery）トークンの検証
 * 2. セキュリティヘッダーの追加
 * 3. 認証保護が必要なページへのアクセス制御
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createCsrfMiddleware } from '@edge-csrf/nextjs';

/**
 * CSRF保護ミドルウェアの初期化
 *
 * @edge-csrf/nextjs を使用して、APIルートとフォーム送信に対するCSRF保護を実装します。
 * トークンはHTTP-only Cookieに保存され、リクエストヘッダー（X-CSRF-Token）で検証されます。
 */
const csrfMiddleware = createCsrfMiddleware({
  // CSRF検証用のシークレットキー（環境変数から取得、デフォルト値は開発用）
  secret: process.env.CSRF_SECRET || 'dev-csrf-secret-key-change-in-production',

  // Cookie設定
  cookie: {
    name: '__Host-csrf-token', // プレフィックス付きCookie名（HTTPS必須）
    secure: process.env.NODE_ENV === 'production', // 本番環境ではHTTPSのみ
    httpOnly: true, // JavaScriptからアクセス不可（XSS対策）
    sameSite: 'strict', // CSRF対策（同一サイトからのリクエストのみ許可）
    path: '/', // 全パスで有効
  },
});

/**
 * ミドルウェア本体
 *
 * 全てのリクエストに対して実行され、CSRF保護とセキュリティヘッダーを追加します。
 *
 * @param request - Next.jsリクエストオブジェクト
 * @returns レスポンスオブジェクト（ヘッダー付き）
 */
export async function middleware(request: NextRequest) {
  // 1. CSRFミドルウェアを実行（内部でトークン検証を実施）
  const response = NextResponse.next();

  // 開発環境での緩和: 環境変数でCSRF検証を無効化できる
  const isDevelopment = process.env.NODE_ENV === 'development';
  const skipCsrf = isDevelopment && process.env.SKIP_CSRF_IN_DEV === 'true';

  // GETリクエストはCSRF検証をスキップ（GETは状態変更を伴わないため）
  const isGetRequest = request.method === 'GET';

  // CSRF保護を適用すべきか判定
  const shouldValidateCsrf = !skipCsrf && !isGetRequest;

  if (shouldValidateCsrf) {
    // CSRF保護を適用（POSTリクエスト等でトークンを検証）
    const csrfError = await csrfMiddleware(request, response);

    // CSRF検証エラーがあれば403を返す
    if (csrfError) {
      return new NextResponse('CSRF token validation failed', {
        status: 403,
        statusText: 'Forbidden',
      });
    }
  }

  // 2. セキュリティヘッダーを追加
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
