/**
 * Review Sessions API クライアント
 * アトミック操作（Session + Messages）を提供
 * ⚠️ apiClient経由でProxyを使用（認証Cookie送信のため）
 */

import apiClient from './client';

// リクエスト型定義
export interface MessageData {
  content: string; // ユーザーの質問
  code: string; // originalCode
  language?: string;
}

export interface AssistantMessageData {
  content: string; // Markdownレスポンス
  code?: string; // improvedCode（改善コードが生成されない場合はundefined）
  model_name: string;
  language?: string;
}

export interface CreateReviewSessionRequest {
  title: string; // 質問の先頭50文字
  user_message: MessageData;
  assistant_message: AssistantMessageData;
}

export interface AppendMessagesRequest {
  user_message: MessageData;
  assistant_message: AssistantMessageData;
}

// レスポンス型定義
export interface ReviewSessionResponse {
  session_id: string;
  user_message_id: string;
  assistant_message_id: string;
  created_at: string;
}

/**
 * 初回レビューセッション作成（アトミック操作）
 * ⚠️ apiClient経由でProxyを使用（認証Cookie送信）
 */
export const createReviewSession = async (
  data: CreateReviewSessionRequest
): Promise<ReviewSessionResponse> => {
  const response = await apiClient.post<ReviewSessionResponse>(
    '/backend-proxy/v1/sessions/review',
    data
  );
  return response.data;
};

/**
 * 既存セッションにメッセージ追加（アトミック操作）
 * ⚠️ apiClient経由でProxyを使用（認証Cookie送信）
 */
export const appendMessages = async (
  sessionId: string,
  data: AppendMessagesRequest
): Promise<ReviewSessionResponse> => {
  const response = await apiClient.post<ReviewSessionResponse>(
    `/backend-proxy/v1/sessions/${sessionId}/messages`,
    data
  );
  return response.data;
};
