/**
 * セッションAPI関数
 *
 * バックエンドの/api/v1/sessionsエンドポイントとの通信を担当します。
 */
import apiClient from './client';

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
 * ユーザーのチャットセッション一覧を取得する
 *
 * @param params フィルタリング・ページネーションパラメータ
 * @returns チャットセッション一覧（作成日時降順）
 * @throws 403: 他のユーザーのセッションを取得しようとした
 * @throws 500: サーバーエラー
 */
export const getSessions = async (
  params: GetSessionsParams = {}
): Promise<ChatSessionResponse[]> => {
  const response = await apiClient.get<ChatSessionResponse[]>(
    '/api/v1/sessions',
    {
      params,
    }
  );
  return response.data;
};

/**
 * 特定のセッション情報を取得する（メッセージ含む）
 *
 * @param sessionId セッションID（UUID）
 * @param includeMessages メッセージを含めるか（デフォルト: true）
 * @returns セッション情報（メッセージ含む）
 * @throws 403: 他のユーザーのセッションを取得しようとした
 * @throws 404: セッションが見つからない
 * @throws 500: サーバーエラー
 */
export const getSessionWithMessages = async (
  sessionId: string,
  includeMessages: boolean = true
): Promise<ChatSessionResponseWithMessages> => {
  const response = await apiClient.get<ChatSessionResponseWithMessages>(
    `/api/v1/sessions/${sessionId}`,
    {
      params: { include_messages: includeMessages },
    }
  );
  return response.data;
};

/**
 * 特定のセッション情報を取得する（メッセージなし、互換性維持用）
 *
 * @param sessionId セッションID（UUID）
 * @returns セッション情報
 * @throws 403: 他のユーザーのセッションを取得しようとした
 * @throws 404: セッションが見つからない
 * @throws 500: サーバーエラー
 */
export const getSession = async (
  sessionId: string
): Promise<ChatSessionResponse> => {
  const response = await apiClient.get<ChatSessionResponse>(
    `/api/v1/sessions/${sessionId}`,
    {
      params: { include_messages: false },
    }
  );
  return response.data;
};

/**
 * セッションを削除する（ソフトデリート）
 *
 * @param sessionId セッションID（UUID）
 * @throws 403: 他のユーザーのセッションを削除しようとした
 * @throws 404: セッションが見つからない
 * @throws 500: サーバーエラー
 */
export const deleteSession = async (sessionId: string): Promise<void> => {
  await apiClient.delete(`/api/v1/sessions/${sessionId}`);
};
