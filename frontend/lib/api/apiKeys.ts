/**
 * APIキー管理のAPIクライアント
 * 認証: HTTP-only Cookieによる自動認証（Authorization Bearerヘッダーは不要）
 */

import { getSession } from 'next-auth/react';
import {
  type ApiKeyStatusResponse,
  ApiKeyValidationResponse,
} from '@/types/apiKey';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * APIキーの登録状態を取得
 */
export const getApiKeyStatus = async (): Promise<ApiKeyStatusResponse> => {
  // セッション確認（ログイン済みかチェック）
  const session = await getSession();
  if (!session) {
    throw new Error('認証が必要です。ログインしてください。');
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/api-keys/status`, {
    method: 'GET',
    credentials: 'include', // Cookieを自動送信
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('APIキーの状態取得に失敗しました');
  }

  return response.json();
};

/**
 * APIキーを登録
 */
export const registerApiKey = async (
  apiKey: string
): Promise<ApiKeyStatusResponse> => {
  // セッション確認（ログイン済みかチェック）
  const session = await getSession();
  if (!session) {
    throw new Error('認証が必要です。ログインしてください。');
  }

  // デバッグログ: セッション情報
  console.log('[API DEBUG] Session:', {
    user: session.user?.email,
    expires: session.expires,
  });

  const response = await fetch(`${API_BASE_URL}/api/v1/api-keys/register`, {
    method: 'POST',
    credentials: 'include', // Cookieを自動送信
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ api_key: apiKey }),
  });

  // デバッグログ: レスポンス情報
  console.log('[API DEBUG] Response status:', response.status);
  console.log('[API DEBUG] Response headers:', {
    contentType: response.headers.get('content-type'),
  });

  if (!response.ok) {
    const error = await response.json();
    console.error('[API DEBUG] Error response:', error);
    throw new Error(error.detail || 'APIキーの登録に失敗しました');
  }

  return response.json();
};

/**
 * APIキーを更新
 */
export const updateApiKey = async (
  apiKey: string
): Promise<ApiKeyStatusResponse> => {
  // セッション確認（ログイン済みかチェック）
  const session = await getSession();
  if (!session) {
    throw new Error('認証が必要です。ログインしてください。');
  }

  // デバッグログ: セッション情報
  console.log('[API DEBUG] Session:', {
    user: session.user?.email,
    expires: session.expires,
  });

  const response = await fetch(`${API_BASE_URL}/api/v1/api-keys/update`, {
    method: 'PUT',
    credentials: 'include', // Cookieを自動送信
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ api_key: apiKey }),
  });

  // デバッグログ: レスポンス情報
  console.log('[API DEBUG] Response status:', response.status);
  console.log('[API DEBUG] Response headers:', {
    contentType: response.headers.get('content-type'),
  });

  if (!response.ok) {
    const error = await response.json();
    console.error('[API DEBUG] Error response:', error);
    throw new Error(error.detail || 'APIキーの更新に失敗しました');
  }

  return response.json();
};

/**
 * APIキーを削除
 */
export const deleteApiKey = async (): Promise<void> => {
  // セッション確認（ログイン済みかチェック）
  const session = await getSession();
  if (!session) {
    throw new Error('認証が必要です。ログインしてください。');
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/api-keys/delete`, {
    method: 'DELETE',
    credentials: 'include', // Cookieを自動送信
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'APIキーの削除に失敗しました');
  }
};
