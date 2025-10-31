/**
 * サーバーサイド専用のAPI呼び出しユーティリティ
 * Server Componentsで使用
 *
 * SSRからバックエンドへのAPI呼び出しは、Next.jsプロキシを経由できないため、
 * JWTトークンを直接生成してAuthorizationヘッダーで送信する。
 */

import jwt from 'jsonwebtoken';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { config } from '@/lib/config';
import type { ApiKeyStatusResponse } from '@/types/apiKey';
import type {
  ChatSessionResponse,
  ChatSessionResponseWithMessages,
  GetSessionsParams,
} from './sessions';

/**
 * SSR用: NextAuthセッションからJWTを生成してAuthorizationヘッダーを作成
 */
async function createAuthHeaders(): Promise<Record<string, string>> {
  try {
    // NextAuth.jsのセッションをサーバーサイドで取得
    const session = await getServerSession(authOptions);

    if (!session || !session.user || !session.user.email) {
      return {
        'Content-Type': 'application/json',
      };
    }

    // JWT生成（バックエンドが検証可能な形式）
    const jwtToken = jwt.sign(
      {
        email: session.user.email,
        name: session.user.name,
        image: session.user.image,
        userId: session.user.id,
      },
      config.nextAuth.secret,
      {
        algorithm: 'HS256',
        expiresIn: '15m', // 15分の短命トークン
      }
    );

    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwtToken}`,
    };
  } catch (error) {
    console.error('[SSR AUTH] Failed to create auth headers:', error);
    return {
      'Content-Type': 'application/json',
    };
  }
}

/**
 * サーバーサイドでAPIキー状態を取得
 */
export const getApiKeyStatusServer =
  async (): Promise<ApiKeyStatusResponse | null> => {
    try {
      // JWT生成してAuthorizationヘッダーを作成
      const headers = await createAuthHeaders();

      // Authorizationヘッダーがない = 未ログイン
      if (!headers.Authorization) {
        return null;
      }

      const response = await fetch(
        `${config.backendUrl}/api/v1/api-keys/status`,
        {
          method: 'GET',
          headers,
          cache: 'no-store', // SSR用にキャッシュを無効化
        }
      );

      // 403はログイン済みだがAPIキー未登録 → null返却（エラーではない）
      if (response.status === 403) {
        return null;
      }

      if (!response.ok) {
        console.error('Failed to fetch API key status:', response.status);
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching API key status:', error);
      return null;
    }
  };

/**
 * サーバーサイドでユーザー情報を取得
 *
 * @param userId ユーザーID（UUID）
 * @returns ユーザー情報、エラー時はnull
 */
export const getUserServer = async (
  userId: string
): Promise<{ openai_api_key_encrypted?: string | null } | null> => {
  try {
    // JWT生成してAuthorizationヘッダーを作成
    const headers = await createAuthHeaders();

    // Authorizationヘッダーがない = 未ログイン
    if (!headers.Authorization) {
      return null;
    }

    const response = await fetch(
      `${config.backendUrl}/api/v1/users/${userId}`,
      {
        method: 'GET',
        headers,
        cache: 'no-store', // SSR用にキャッシュを無効化
      }
    );

    if (!response.ok) {
      console.error(
        `[SSR] Failed to fetch user data: ${response.status} ${response.statusText}`
      );
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error('[SSR] Error fetching user data:', error);
    return null;
  }
};

/**
 * サーバーサイドでセッション詳細を取得（メッセージ含む）
 *
 * @param sessionId セッションID（UUID）
 * @returns セッション情報（メッセージ含む）、エラー時はnull
 */
export const getSessionWithMessagesServer = async (
  sessionId: string
): Promise<ChatSessionResponseWithMessages | null> => {
  try {
    // JWT生成してAuthorizationヘッダーを作成
    const headers = await createAuthHeaders();

    // Authorizationヘッダーがない = 未ログイン
    if (!headers.Authorization) {
      return null;
    }

    const response = await fetch(
      `${config.backendUrl}/api/v1/sessions/${sessionId}?include_messages=true`,
      {
        method: 'GET',
        headers,
        cache: 'no-store', // SSR用にキャッシュを無効化
      }
    );

    if (!response.ok) {
      // 403の場合は認証エラー（開発中はモックデータにフォールバック）
      if (response.status === 403) {
        console.warn(
          `[HISTORY] Session ${sessionId} access denied, using mock data for development`
        );
      } else {
        console.warn(
          `[HISTORY] Failed to fetch session ${sessionId}: ${response.status}, using mock data`
        );
      }
      return null;
    }

    return await response.json();
  } catch (_error) {
    console.warn(
      `[HISTORY] Network error fetching session ${sessionId}, using mock data for development`
    );
    return null;
  }
};

/**
 * サーバーサイドでセッション一覧を取得
 *
 * @param params フィルタリング・ページネーションパラメータ
 * @returns セッション一覧（作成日時降順）、エラー時は空配列
 */
export const getSessionsServer = async (
  params: GetSessionsParams = {}
): Promise<ChatSessionResponse[]> => {
  try {
    // JWT生成してAuthorizationヘッダーを作成
    const headers = await createAuthHeaders();

    // Authorizationヘッダーがない = 未ログイン
    if (!headers.Authorization) {
      return [];
    }

    // クエリパラメータ構築
    const queryParams = new URLSearchParams();
    if (params.language) queryParams.append('language', params.language);
    if (params.model) queryParams.append('model', params.model);
    if (params.search) queryParams.append('search', params.search);
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.offset) queryParams.append('offset', params.offset.toString());

    const queryString = queryParams.toString();
    const url = `${config.backendUrl}/api/v1/sessions${queryString ? `?${queryString}` : ''}`;

    const response = await fetch(url, {
      method: 'GET',
      headers,
      cache: 'no-store', // SSR用にキャッシュを無効化
    });

    if (!response.ok) {
      console.error(`[HISTORY] Failed to fetch sessions: ${response.status}`);
      return [];
    }

    return await response.json();
  } catch (error) {
    console.error('[HISTORY] Network error fetching sessions:', error);
    return [];
  }
};
