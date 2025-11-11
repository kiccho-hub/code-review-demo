import jwt from 'jsonwebtoken';
import { type NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { config } from '@/lib/config';

/**
 * バックエンドAPIプロキシ
 *
 * フロントエンドからバックエンドへのAPI呼び出しを中継し、認証処理を行います。
 *
 * ## 認証フロー:
 * 1. フロントエンド: JWEトークンをCookieから取得（NextAuth.jsのデフォルト形式）
 * 2. このプロキシ: JWEをデコード → JWT（HS256署名）に変換
 * 3. バックエンド: JWT（Authorizationヘッダー）を検証 → ユーザー認証
 *
 * ## 対応するエンドポイント:
 * - GET    /api/backend-proxy/v1/api-keys/status
 * - POST   /api/backend-proxy/v1/api-keys/register
 * - PUT    /api/backend-proxy/v1/api-keys/update
 * - DELETE /api/backend-proxy/v1/api-keys/delete
 * - POST   /api/backend-proxy/v1/reviews/stream (GPT-4o)
 */

/**
 * 全HTTPメソッドに対応するプロキシハンドラー
 */
async function handleRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;

  // 末尾スラッシュを保持するため、元のパスから取得
  const originalPath = request.nextUrl.pathname.replace(
    '/api/backend-proxy/',
    ''
  );
  const targetPath = originalPath;

  // クエリパラメータを元のリクエストから取得して転送
  const queryString = request.nextUrl.searchParams.toString();
  const targetUrl = `${config.backendUrl}/api/${targetPath}${queryString ? `?${queryString}` : ''}`;

  try {
    // 1. NextAuth.jsのJWEトークンをCookieから取得してデコード
    const token = await getToken({
      req: request,
      secret: config.nextAuth.secret,
    });

    if (!token) {
      return NextResponse.json(
        { detail: 'Authentication required' },
        { status: 401 }
      );
    }

    // 2. JWEトークン（NextAuth.js内部形式）→ JWT（HS256）に変換
    // バックエンドのpython-joseライブラリで検証可能な形式にする
    const jwtToken = jwt.sign(
      {
        email: token.email,
        name: token.name,
        image: token.image,
        userId: token.userId,
      },
      config.nextAuth.secret,
      {
        algorithm: 'HS256',
        expiresIn: '15m', // JWT有効期限: 15分（リクエストごとに再生成）
      }
    );

    // 3. リクエストボディを取得（POST/PUTの場合）
    let body = null;
    if (request.method === 'POST' || request.method === 'PUT') {
      const text = await request.text();
      if (text) {
        try {
          body = JSON.parse(text);
        } catch (error) {
          console.error('[PROXY ERROR] Failed to parse request body:', error);
          return NextResponse.json(
            { detail: 'Invalid JSON in request body' },
            { status: 400 }
          );
        }
      }
    }

    // 4. バックエンドAPIを呼び出し（JWTをAuthorizationヘッダーに付与）
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwtToken}`,
    };

    const backendResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    // 5. バックエンドのレスポンスをフロントエンドに返却
    // SSEストリーミングレスポンス（text/event-stream）の場合はそのまま転送
    const contentType = backendResponse.headers.get('content-type');
    if (contentType?.includes('text/event-stream')) {
      // SSEレスポンスをそのまま返す
      return new NextResponse(backendResponse.body, {
        status: backendResponse.status,
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        },
      });
    }

    // 通常のJSON/テキストレスポンスの処理
    // 204 No Content の場合は空レスポンスを返す（ボディなし）
    if (backendResponse.status === 204) {
      return new NextResponse(null, {
        status: 204,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    // 通常のJSONレスポンス処理
    let responseData: unknown;
    try {
      responseData = await backendResponse.json();
    } catch (error) {
      console.error('[PROXY ERROR] Failed to parse backend response:', error);

      // エラーレスポンスの場合はステータスメッセージをフォールバック
      if (!backendResponse.ok) {
        return NextResponse.json(
          { detail: backendResponse.statusText || 'Backend error' },
          { status: backendResponse.status }
        );
      }

      // 成功レスポンスでJSONパース失敗の場合は502エラー
      return NextResponse.json(
        { detail: 'Invalid backend response format' },
        { status: 502 }
      );
    }

    return NextResponse.json(responseData, { status: backendResponse.status });
  } catch (error) {
    console.error('[PROXY ERROR] Proxy request failed:', error);
    if (error instanceof Error) {
      console.error('[PROXY ERROR] Error details:', error.message, error.stack);
    }
    return NextResponse.json(
      { detail: 'Internal server error' },
      { status: 500 }
    );
  }
}

// 各HTTPメソッドのエクスポート
export const GET = handleRequest;
export const POST = handleRequest;
export const PUT = handleRequest;
export const DELETE = handleRequest;
