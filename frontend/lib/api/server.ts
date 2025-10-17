/**
 * サーバーサイド専用のAPI呼び出しユーティリティ
 * Server Componentsで使用（cookies()を利用）
 */

import { cookies } from 'next/headers';
import type { ApiKeyStatusResponse } from '@/types/apiKey';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * サーバーサイドでAPIキー状態を取得
 */
export const getApiKeyStatusServer =
  async (): Promise<ApiKeyStatusResponse | null> => {
    try {
      const cookieStore = await cookies();
      const sessionToken = cookieStore.get('next-auth.session-token')?.value;

      if (!sessionToken) {
        // 未ログインの場合はnullを返す
        return null;
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/api-keys/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `next-auth.session-token=${sessionToken}`,
        },
        cache: 'no-store', // SSR用にキャッシュを無効化
      });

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
