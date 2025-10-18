/**
 * セッションAPI関数
 *
 * バックエンドの/api/v1/sessionsエンドポイントとの通信を担当します。
 */
import apiClient from './client';

export interface ChatSessionResponse {
  id: string; // UUID
  user_id: string; // UUID
  title: string;
  language?: string | null;
  created_at: string;
  updated_at: string;
}

export interface GetSessionsParams {
  user_id?: string;
  language?: string;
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
 * 特定のセッション情報を取得する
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
    `/api/v1/sessions/${sessionId}`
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
