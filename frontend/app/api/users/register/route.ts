import { type NextRequest, NextResponse } from 'next/server';
import { config } from '@/lib/config';

/**
 * ユーザー登録API（認証不要）
 *
 * NextAuth.jsのOAuth認証時にのみ使用されるエンドポイント。
 * Google OAuthで取得したプロフィール情報をバックエンドに登録します。
 *
 * ## セキュリティ:
 * - このエンドポイントは認証不要（OAuth認証時はまだセッションが存在しないため）
 * - バックエンドは重複登録チェックを実装済み（emailのUNIQUE制約）
 * - 本番環境ではCORS設定、レート制限、IP制限で保護する必要がある
 *
 * @param request - NextRequest オブジェクト
 * @returns NextResponse - 作成されたユーザー情報または既存ユーザー情報
 */
export async function POST(request: NextRequest) {
  try {
    // リクエストボディを取得
    const body = await request.json();

    console.log('[AUTH REGISTER] Creating user in backend:', {
      email: body.email,
      name: body.name,
    });

    // バックエンドAPIを直接呼び出し（認証なし）
    const backendResponse = await fetch(`${config.backendUrl}/api/v1/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    console.log(
      `[AUTH REGISTER] Backend response: ${backendResponse.status} ${backendResponse.statusText}`
    );

    // レスポンスをパース
    const responseData = await backendResponse.json();

    // エラーレスポンスの場合
    if (!backendResponse.ok) {
      console.error('[AUTH REGISTER ERROR] Backend error:', responseData);
      return NextResponse.json(responseData, {
        status: backendResponse.status,
      });
    }

    // 成功レスポンス
    console.log('[AUTH REGISTER] User created successfully:', responseData.id);
    return NextResponse.json(responseData, { status: backendResponse.status });
  } catch (error) {
    console.error('[AUTH REGISTER ERROR] Failed to register user:', error);
    if (error instanceof Error) {
      console.error(
        '[AUTH REGISTER ERROR] Error details:',
        error.message,
        error.stack
      );
    }
    return NextResponse.json(
      { detail: 'Failed to register user' },
      { status: 500 }
    );
  }
}
