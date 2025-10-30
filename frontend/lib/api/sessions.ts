/**
 * セッションAPI関数
 *
 * バックエンドの/api/v1/sessionsエンドポイントとの通信を担当します。
 */
import type { AxiosError } from 'axios';
import apiClient from './client';
import {
  getErrorMessage,
  getNetworkErrorMessage,
} from '@/lib/errors/errorMessages';

export interface MessageResponse {
  id: string; // UUID
  chat_session_id: string; // UUID
  role: 'user' | 'assistant';
  content: string;
  code?: string | null; // user: originalCode / assistant: improvedCode
  language?: string | null;
  review_perspective?: string | null;
  model_name?: string | null;
  created_at: string;
}

export interface ChatSessionResponse {
  id: string; // UUID
  user_id: string; // UUID
  title: string;
  language?: string | null;
  model?: string | null; // LLMモデル（tinyswallow / gpt-4o）
  created_at: string;
  updated_at: string;
}

export interface ChatSessionResponseWithMessages extends ChatSessionResponse {
  messages: MessageResponse[];
}

export interface GetSessionsParams {
  user_id?: string;
  language?: string;
  model?: string; // LLMモデルフィルター（tinyswallow / gpt-4o）
  search?: string;
  limit?: number;
  offset?: number;
}

/**
 * ユーザーのチャットセッション一覧を取得する（クライアント用）
 * ⚠️ Client Componentから使用。Proxy経由で認証Cookie送信。
 *
 * @param params フィルタリング・ページネーションパラメータ
 * @returns チャットセッション一覧（作成日時降順）
 * @throws 401: 認証が必要
 * @throws 403: 他のユーザーのセッションを取得しようとした
 * @throws 500: サーバーエラー
 */
export const getSessions = async (
  params: GetSessionsParams = {}
): Promise<ChatSessionResponse[]> => {
  try {
    const response = await apiClient.get<ChatSessionResponse[]>(
      '/backend-proxy/v1/sessions',
      {
        params,
      }
    );
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;

    // ネットワークエラー（レスポンスなし）
    if (!axiosError.response) {
      const networkError = getNetworkErrorMessage();
      throw new Error(networkError.message);
    }

    // HTTPエラー（ステータスコード付き）
    const statusCode = axiosError.response.status;
    const errorMsg = getErrorMessage(statusCode);
    throw new Error(errorMsg.message);
  }
};

/**
 * 特定のセッション情報を取得する（メッセージ含む、クライアント用）
 * ⚠️ Client Componentから使用。Proxy経由で認証Cookie送信。
 *
 * @param sessionId セッションID（UUID）
 * @param includeMessages メッセージを含めるか（デフォルト: true）
 * @returns セッション情報（メッセージ含む）
 * @throws 401: 認証が必要
 * @throws 403: 他のユーザーのセッションを取得しようとした
 * @throws 404: セッションが見つからない
 * @throws 500: サーバーエラー
 */
export const getSessionWithMessages = async (
  sessionId: string,
  includeMessages: boolean = true
): Promise<ChatSessionResponseWithMessages> => {
  try {
    const response = await apiClient.get<ChatSessionResponseWithMessages>(
      `/backend-proxy/v1/sessions/${sessionId}`,
      {
        params: { include_messages: includeMessages },
      }
    );
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;

    // ネットワークエラー（レスポンスなし）
    if (!axiosError.response) {
      const networkError = getNetworkErrorMessage();
      throw new Error(networkError.message);
    }

    // HTTPエラー（ステータスコード付き）
    const statusCode = axiosError.response.status;
    const errorMsg = getErrorMessage(statusCode);
    throw new Error(errorMsg.message);
  }
};

/**
 * 特定のセッション情報を取得する（メッセージなし、互換性維持用、クライアント用）
 * ⚠️ Client Componentから使用。Proxy経由で認証Cookie送信。
 *
 * @param sessionId セッションID（UUID）
 * @returns セッション情報
 * @throws 401: 認証が必要
 * @throws 403: 他のユーザーのセッションを取得しようとした
 * @throws 404: セッションが見つからない
 * @throws 500: サーバーエラー
 */
export const getSession = async (
  sessionId: string
): Promise<ChatSessionResponse> => {
  try {
    const response = await apiClient.get<ChatSessionResponse>(
      `/backend-proxy/v1/sessions/${sessionId}`,
      {
        params: { include_messages: false },
      }
    );
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;

    // ネットワークエラー（レスポンスなし）
    if (!axiosError.response) {
      const networkError = getNetworkErrorMessage();
      throw new Error(networkError.message);
    }

    // HTTPエラー（ステータスコード付き）
    const statusCode = axiosError.response.status;
    const errorMsg = getErrorMessage(statusCode);
    throw new Error(errorMsg.message);
  }
};

/**
 * セッションを削除する（ソフトデリート、クライアント用）
 * ⚠️ Client Componentから使用。Proxy経由で認証Cookie送信。
 *
 * @param sessionId セッションID（UUID）
 * @throws 401: 認証が必要
 * @throws 403: 他のユーザーのセッションを削除しようとした
 * @throws 404: セッションが見つからない
 * @throws 500: サーバーエラー
 */
export const deleteSession = async (sessionId: string): Promise<void> => {
  console.log(`[DELETE SESSION] Attempting to delete session: ${sessionId}`);
  console.log(`[DELETE SESSION] URL: /backend-proxy/v1/sessions/${sessionId}`);

  try {
    await apiClient.delete(`/backend-proxy/v1/sessions/${sessionId}`);
    console.log(`[DELETE SESSION] Successfully deleted session: ${sessionId}`);
  } catch (error) {
    const axiosError = error as AxiosError;

    console.error(
      `[DELETE SESSION] Failed to delete session: ${sessionId}`,
      error
    );

    // ネットワークエラー（レスポンスなし）
    if (!axiosError.response) {
      const networkError = getNetworkErrorMessage();
      throw new Error(networkError.message);
    }

    // HTTPエラー（ステータスコード付き）
    const statusCode = axiosError.response.status;
    const errorMsg = getErrorMessage(statusCode);
    throw new Error(errorMsg.message);
  }
};
