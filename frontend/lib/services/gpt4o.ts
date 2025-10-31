/**
 * GPT-4o API通信サービス
 * SSEストリーミングでリアルタイムレビュー結果を取得
 */

import { isDevelopment } from '@/lib/config';
import type { ReviewPerspective } from '@/lib/prompts/reviewPrompts';

/**
 * 生成モード
 */
type GenerationMode = 'review' | 'chat';

/**
 * GPT-4o生成パラメータ
 */
export interface GPT4oGenerateParams {
  code: string;
  language: string;
  mode: GenerationMode;
  perspective?: ReviewPerspective; // reviewモード時のみ必須
  input?: string; // chatモード時のみ必須
  onChunk: (chunk: string) => void;
  onComplete: () => void;
  onError: (error: string) => void;
}

/**
 * GPT-4o APIリクエストボディ型
 */
interface GPT4oRequestBody {
  code: string;
  language: string;
  mode: GenerationMode;
  perspective?: ReviewPerspective;
  input?: string;
}

/**
 * GPT-4oでコードレビューを生成（SSEストリーミング）
 *
 * @param params - 生成パラメータ
 * @throws エラー時はonError()コールバックで通知
 */
export const generateWithGPT4o = async (
  params: GPT4oGenerateParams
): Promise<void> => {
  const {
    code,
    language,
    mode,
    perspective,
    input,
    onChunk,
    onComplete,
    onError,
  } = params;

  try {
    // 1. Next.jsプロキシ経由でバックエンドAPIにリクエスト送信
    // プロキシがCookieからJWEを取得 → JWT変換 → Authorizationヘッダーでバックエンド呼び出し
    const apiUrl = '/api/backend-proxy/v1/reviews/stream';

    // モードに応じてリクエストボディを構築
    const requestBody: GPT4oRequestBody = {
      code,
      language,
      mode,
    };

    // reviewモードではperspectiveを含める
    if (mode === 'review' && perspective) {
      requestBody.perspective = perspective;
    }

    // chatモードではinputを含める
    if (mode === 'chat' && input) {
      requestBody.input = input;
    }

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // HTTP-only CookieをNext.jsサーバーに送信
      body: JSON.stringify(requestBody),
    });

    // 2. HTTPステータスコードチェック
    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ detail: 'Unknown error' }));
      throw new Error(
        errorData.detail || `HTTP ${response.status}: ${response.statusText}`
      );
    }

    // 3. SSEストリームの読み取り
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('ReadableStreamが取得できませんでした');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        if (isDevelopment) {
          console.log('[GPT-4o] Stream completed');
        }
        onComplete();
        break;
      }

      // 4. チャンクをデコードしてバッファに追加
      buffer += decoder.decode(value, { stream: true });

      // 5. SSE形式のデータを行ごとに処理
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // 最後の不完全な行はバッファに残す

      for (const line of lines) {
        if (!line.trim() || !line.startsWith('data: ')) {
          continue;
        }

        const data = line.slice(6); // "data: " を除去

        // ストリーム終了シグナル
        if (data === '[DONE]') {
          if (isDevelopment) {
            console.log('[GPT-4o] Received [DONE] signal');
          }
          onComplete();
          return;
        }

        try {
          const parsed = JSON.parse(data);

          // エラーメッセージの場合
          if (parsed.error) {
            if (isDevelopment) {
              console.error('[GPT-4o] Server error:', parsed.error);
            }
            onError(parsed.error);
            return;
          }

          // コンテンツチャンクの場合
          if (parsed.content) {
            onChunk(parsed.content);
          }
        } catch (parseError) {
          if (isDevelopment) {
            console.error(
              '[GPT-4o] JSON parse error:',
              parseError,
              'Data:',
              data
            );
          }
        }
      }
    }
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : 'GPT-4oの生成中にエラーが発生しました';

    if (isDevelopment) {
      console.error('[GPT-4o] Generation error:', error);
    }

    onError(errorMessage);
  }
};
