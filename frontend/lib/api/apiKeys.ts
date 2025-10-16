/**
 * APIキー管理のAPIクライアント
 */

import { ApiKeyStatusResponse, ApiKeyValidationResponse } from '@/types/apiKey';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * APIキーの登録状態を取得
 */
export const getApiKeyStatus = async (): Promise<ApiKeyStatusResponse> => {
  const response = await fetch(`${API_BASE_URL}/v1/api-keys/status`, {
    method: 'GET',
    credentials: 'include',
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
  const response = await fetch(`${API_BASE_URL}/v1/api-keys/register`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ api_key: apiKey }),
  });

  if (!response.ok) {
    const error = await response.json();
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
  const response = await fetch(`${API_BASE_URL}/v1/api-keys/update`, {
    method: 'PUT',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ api_key: apiKey }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'APIキーの更新に失敗しました');
  }

  return response.json();
};

/**
 * APIキーを削除
 */
export const deleteApiKey = async (): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/v1/api-keys/delete`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'APIキーの削除に失敗しました');
  }
};
