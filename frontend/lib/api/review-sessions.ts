/**
 * Review Sessions API クライアント
 * アトミック操作（Session + Messages）を提供
 */

import { config } from '@/lib/config';

// リクエスト型定義
export interface MessageData {
  content: string; // ユーザーの質問
  code: string; // originalCode
  language?: string;
}

export interface AssistantMessageData {
  content: string; // Markdownレスポンス
  code: string; // improvedCode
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
 */
export const createReviewSession = async (
  data: CreateReviewSessionRequest
): Promise<ReviewSessionResponse> => {
  const response = await fetch(`${config.backendUrl}/api/v1/sessions/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(`Failed to create review session: ${response.status}`);
  }

  return response.json();
};

/**
 * 既存セッションにメッセージ追加（アトミック操作）
 */
export const appendMessages = async (
  sessionId: string,
  data: AppendMessagesRequest
): Promise<ReviewSessionResponse> => {
  const response = await fetch(
    `${config.backendUrl}/api/v1/sessions/${sessionId}/messages`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to append messages: ${response.status}`);
  }

  return response.json();
};
