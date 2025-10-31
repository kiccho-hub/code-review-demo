/**
 * APIキー管理のAPIクライアント
 *
 * ## 認証フロー:
 * 1. フロントエンド: プロキシ経由でバックエンドAPI呼び出し（`/api/backend-proxy/v1/...`）
 * 2. プロキシ: JWEトークン（Cookie）→ JWT変換 → Authorizationヘッダーに付与
 * 3. バックエンド: JWTを検証 → ユーザー認証
 *
 * ## エンドポイント構造:
 * - 旧: `http://localhost:8000/api/v1/api-keys/status` （Cookie認証、非推奨）
 * - 新: `/api/backend-proxy/v1/api-keys/status` （プロキシ経由、推奨）
 */

import { getSession } from 'next-auth/react';
import { getErrorMessage } from '@/lib/errors/errorMessages';
import type { ApiKeyStatusResponse } from '@/types/apiKey';

// プロキシ経由でバックエンドAPIを呼び出す（相対パス）
const PROXY_BASE_URL = '/api/backend-proxy';

/**
 * APIキーの登録状態を取得
 */
export const getApiKeyStatus = async (): Promise<ApiKeyStatusResponse> => {
  // セッション確認（ログイン済みかチェック）
  const session = await getSession();
  if (!session) {
    throw new Error('認証が必要です。ログインしてください。');
  }

  // プロキシ経由でバックエンドAPIを呼び出し（JWE→JWT変換をプロキシが実行）
  const response = await fetch(`${PROXY_BASE_URL}/v1/api-keys/status`, {
    method: 'GET',
    credentials: 'include', // Cookieを自動送信（JWEトークン）
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const statusCode = response.status;
    const errorMsg = getErrorMessage(statusCode);
    throw new Error(errorMsg.message);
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

  // プロキシ経由でバックエンドAPIを呼び出し（JWE→JWT変換をプロキシが実行）
  const response = await fetch(`${PROXY_BASE_URL}/v1/api-keys/register`, {
    method: 'POST',
    credentials: 'include', // Cookieを自動送信（JWEトークン）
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
    const statusCode = response.status;
    const errorMsg = getErrorMessage(statusCode);

    // バックエンドからの詳細エラーメッセージがあれば取得（開発時のデバッグ用）
    try {
      const error = await response.json();
      console.error('[API DEBUG] Error response:', error);
    } catch {
      // JSON解析エラーは無視
    }

    throw new Error(errorMsg.message);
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

  // プロキシ経由でバックエンドAPIを呼び出し（JWE→JWT変換をプロキシが実行）
  const response = await fetch(`${PROXY_BASE_URL}/v1/api-keys/update`, {
    method: 'PUT',
    credentials: 'include', // Cookieを自動送信（JWEトークン）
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
    const statusCode = response.status;
    const errorMsg = getErrorMessage(statusCode);

    // バックエンドからの詳細エラーメッセージがあれば取得（開発時のデバッグ用）
    try {
      const error = await response.json();
      console.error('[API DEBUG] Error response:', error);
    } catch {
      // JSON解析エラーは無視
    }

    throw new Error(errorMsg.message);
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

  // プロキシ経由でバックエンドAPIを呼び出し（JWE→JWT変換をプロキシが実行）
  const response = await fetch(`${PROXY_BASE_URL}/v1/api-keys/delete`, {
    method: 'DELETE',
    credentials: 'include', // Cookieを自動送信（JWEトークン）
  });

  if (!response.ok) {
    const statusCode = response.status;
    const errorMsg = getErrorMessage(statusCode);

    // バックエンドからの詳細エラーメッセージがあれば取得（開発時のデバッグ用）
    try {
      const error = await response.json();
      console.error('[API DEBUG] Error response:', error);
    } catch {
      // JSON解析エラーは無視
    }

    throw new Error(errorMsg.message);
  }
};
