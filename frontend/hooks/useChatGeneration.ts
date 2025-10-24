/**
 * チャット生成Hook
 *
 * モデル別（TinySwallow / GPT-4o）のメッセージ生成ロジックを提供
 * CodeReviewClientから生成ロジックを分離し、再利用可能にする
 */
import type { Message } from '@/components/features/new';
import { CHARACTER_LIMITS, MODEL_NAMES, type ModelName } from '@/lib/constants';
import {
  getTinySwallowService,
  SYSTEM_PROMPT_EXPLAIN,
  SYSTEM_PROMPT_REVIEW,
} from '@/lib/services/tinyswallow';
import { useCallback, useEffect, useState } from 'react';

interface UseChatGenerationOptions {
  selectedModel: ModelName;
  reviewStyle: 'review' | 'explain';
  isAuthenticated: boolean;
  onError?: (error: Error) => void;
  onStreamChunk?: (chunk: string) => void; // ストリーミング時のチャンクコールバック
}

export const useChatGeneration = ({
  selectedModel,
  reviewStyle,
  isAuthenticated,
  onError,
  onStreamChunk,
}: UseChatGenerationOptions) => {
  const [isGenerating, setIsGenerating] = useState(false);

  /**
   * メッセージ生成（ストリーミング対応）
   *
   * @param messages - 会話履歴を含む全メッセージ
   * @param userInput - ユーザーの新しい入力
   * @param language - プログラミング言語
   * @param isFirstMessage - 最初のメッセージかどうか
   * @returns 生成されたAIレスポンス
   */
  const generateMessage = useCallback(
    async (
      messages: Message[],
      userInput: string,
      language: string,
      isFirstMessage: boolean
    ): Promise<string> => {
      setIsGenerating(true);

      try {
        if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
          // TinySwallow生成（ストリーミング対応）
          const res = await generateWithTinySwallow(
            messages,
            userInput,
            language,
            isFirstMessage,
            reviewStyle,
            isAuthenticated,
            onStreamChunk
          );
          setIsGenerating(false);

          return res;
        } else if (selectedModel === MODEL_NAMES.GPT4O) {
          // GPT-4o生成（将来実装）
          throw new Error('GPT-4o is not implemented yet');
        }

        throw new Error('Unknown model');
      } catch (error: any) {
        setIsGenerating(false);

        onError?.(error);
        throw error;
      } finally {
      }
    },
    [selectedModel, reviewStyle, isAuthenticated, onError, onStreamChunk]
  );

  /**
   * クリーンアップ関数
   * ページ遷移時にストリーミングを停止し、状態をリセット
   */
  const cleanup = useCallback(() => {
    if (isGenerating) {
      const service = getTinySwallowService();
      service.stopGeneration();
      setIsGenerating(false);
    }
  }, [isGenerating]);

  return {
    isGenerating,
    generateMessage,
    cleanup,
  };
};

/**
 * TinySwallowでメッセージ生成（ストリーミング対応）
 */
async function generateWithTinySwallow(
  messages: Message[],
  userInput: string,
  language: string,
  isFirstMessage: boolean,
  reviewStyle: 'review' | 'explain',
  isAuthenticated: boolean,
  onStreamChunk?: (chunk: string) => void
): Promise<string> {
  const service = getTinySwallowService();

  // プロンプト構築
  const systemPrompt =
    reviewStyle === 'review' ? SYSTEM_PROMPT_REVIEW : SYSTEM_PROMPT_EXPLAIN;

  // AIリクエスト用のメッセージを準備
  // messages[0]がシステムプロンプトであることを前提
  const messagesForAI = [
    // 1. システムプロンプト
    {
      role: 'system' as const,
      content: systemPrompt,
    },

    // 2. 会話履歴と今回の質問を統合（2回目以降）
    ...(messages.length > 1 && !isFirstMessage
      ? [
          {
            role: 'user' as const,
            content: `【重要な指示】
以下に会話履歴と今回の新しい質問を示します。
- 会話履歴は文脈理解のための参考情報です
- 必ず「今回の質問」セクションに記載された内容にのみ回答してください
- 会話履歴の内容を再度説明する必要はありません

===== 会話履歴（参考情報） =====
${messages
  .slice(1) // システムプロンプトを除く
  .filter((msg) => !msg.isAborted) // 停止されたメッセージを除外
  .map(
    (msg) => `[${msg.role === 'user' ? 'ユーザー' : 'あなた'}]: ${msg.content}`
  )
  .join('\n\n')}

===== 今回の質問（これに回答してください） =====
${userInput}

【回答方法】
上記の「今回の質問」に対してのみ回答してください。会話履歴は文脈理解のために使用し、履歴の内容を繰り返す必要はありません。`,
          },
        ]
      : []),

    // 3. 初回の質問（会話履歴なし）
    ...(isFirstMessage
      ? [
          {
            role: 'user' as const,
            content: `以下の${language}コードを${
              reviewStyle === 'review' ? 'レビュー' : '解説'
            }してください：\n\n\`\`\`${language}\n${userInput}\n\`\`\``,
          },
        ]
      : []),
  ];

  // プロンプト総量チェック
  const promptCheck = checkPromptLimit(messagesForAI, isAuthenticated);

  if (!promptCheck.valid) {
    throw new Error(
      `プロンプト総量が上限（${promptCheck.limit.toLocaleString()}文字）を超えています。現在: ${promptCheck.totalLength.toLocaleString()}文字`
    );
  }

  // ストリーミング生成（awaitで待つだけ）
  const fullResponse = await service.generateReviewStreaming(
    messagesForAI,
    (chunk) => {
      // リアルタイムでチャンク通知
      if (onStreamChunk) {
        onStreamChunk(chunk);
      }
    },
    {
      temperature: 0.7,
      top_p: 0.95,
    }
  );

  return fullResponse;
}

/**
 * プロンプト総量が制限を超えていないかチェック
 *
 * @param messages - 送信予定のメッセージ配列
 * @param isAuthenticated - 認証状態
 * @returns チェック結果 { valid: boolean, totalLength: number, limit: number }
 */
function checkPromptLimit(
  messages: Array<{ role: string; content: string }>,
  isAuthenticated: boolean
): { valid: boolean; totalLength: number; limit: number } {
  const totalLength = messages.reduce(
    (sum, msg) => sum + msg.content.length,
    0
  );
  const limit = isAuthenticated
    ? CHARACTER_LIMITS.PROMPT_TOTAL.AUTHENTICATED
    : CHARACTER_LIMITS.PROMPT_TOTAL.GUEST;

  return {
    valid: totalLength <= limit,
    totalLength,
    limit,
  };
}
