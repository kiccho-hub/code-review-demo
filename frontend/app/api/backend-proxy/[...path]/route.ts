import jwt from 'jsonwebtoken';
import { type NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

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
 */

const BACKEND_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

/**
 * 全HTTPメソッドに対応するプロキシハンドラー
 */
async function handleRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetPath = path.join('/');
  const targetUrl = `${BACKEND_BASE_URL}/api/${targetPath}`;

  console.log(
    `[PROXY DEBUG] Incoming request: ${request.method} ${targetPath}`
  );
  console.log(`[PROXY DEBUG] Target URL: ${targetUrl}`);

  try {
    // 1. NextAuth.jsのJWEトークンをCookieから取得してデコード
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET || 'dev-secret-key-12345',
    });

    console.log('[PROXY DEBUG] Token decoded:', token);

    if (!token) {
      console.warn('[PROXY DEBUG] No token found in cookies');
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
      process.env.NEXTAUTH_SECRET || 'dev-secret-key-12345',
      { algorithm: 'HS256' }
    );

    console.log(
      `[PROXY DEBUG] JWT token created: ${jwtToken.substring(0, 20)}...`
    );

    // 3. リクエストボディを取得（POST/PUTの場合）
    let body = null;
    if (request.method === 'POST' || request.method === 'PUT') {
      body = await request.json();
      console.log('[PROXY DEBUG] Request body:', body);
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

    console.log(
      `[PROXY DEBUG] Backend response status: ${backendResponse.status}`
    );

    // 5. バックエンドのレスポンスをフロントエンドに返却
    let responseData;

    // 204 No Content の場合は空オブジェクトを返す
    if (backendResponse.status === 204) {
      console.log('[PROXY DEBUG] No content response (204)');
      responseData = {};
    } else {
      try {
        responseData = await backendResponse.json();
        console.log('[PROXY DEBUG] Backend response data:', responseData);
      } catch (error) {
        console.error('[PROXY ERROR] Failed to parse backend response:', error);
        // レスポンステキストを取得してログに出力（デバッグ用）
        const responseText = await backendResponse.text();
        console.log('[PROXY DEBUG] Response text:', responseText);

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
