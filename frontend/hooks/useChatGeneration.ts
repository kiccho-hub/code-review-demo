/**
 * チャット生成Hook
 *
 * モデル別（TinySwallow / GPT-4o）のメッセージ生成ロジックを提供
 * CodeReviewClientから生成ロジックを分離し、再利用可能にする
 */
import { useCallback, useState } from 'react';
import type { Message } from '@/components/features/new';
import { CHARACTER_LIMITS, MODEL_NAMES, type ModelName } from '@/lib/constants';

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
          return await generateWithTinySwallow(
            messages,
            userInput,
            language,
            isFirstMessage,
            reviewStyle,
            isAuthenticated,
            onStreamChunk
          );
        } else if (selectedModel === MODEL_NAMES.GPT4O) {
          // GPT-4o生成（将来実装）
          throw new Error('GPT-4o is not implemented yet');
        }

        throw new Error('Unknown model');
      } catch (error: any) {
        onError?.(error);
        throw error;
      } finally {
        setIsGenerating(false);
      }
    },
    [selectedModel, reviewStyle, isAuthenticated, onError, onStreamChunk]
  );

  /**
   * 生成を停止
   */
  const stopGeneration = useCallback(async () => {
    if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
      const { getTinySwallowService } = await import(
        '@/lib/services/tinyswallow'
      );
      const service = getTinySwallowService();
      service.stopGeneration();
    }
    setIsGenerating(false);
  }, [selectedModel]);

  return {
    isGenerating,
    generateMessage,
    stopGeneration,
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
  const { getTinySwallowService } = await import('@/lib/services/tinyswallow');
  const { SYSTEM_PROMPT_REVIEW, SYSTEM_PROMPT_EXPLAIN } = await import(
    '@/lib/services/tinyswallow'
  );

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

    // 2. 会話履歴（2回目以降のみ、停止されたメッセージを除外）
    ...(messages.length > 1 // システムプロンプト以外にメッセージがある場合
      ? [
          {
            role: 'user' as const,
            content: `### 会話履歴（参考）\n${messages
              .slice(1) // システムプロンプトを除く
              .filter((msg) => !msg.isAborted) // 停止されたメッセージを除外
              .map(
                (msg) =>
                  `**${msg.role === 'user' ? 'ユーザー' : 'AI'}**: ${msg.content}`
              )
              .join('\n\n')}`,
          },
        ]
      : []),

    // 3. 今回の質問
    {
      role: 'user' as const,
      content: isFirstMessage
        ? `以下の${language}コードを${
            reviewStyle === 'review' ? 'レビュー' : '解説'
          }してください：\n\n\`\`\`${language}\n${userInput}\n\`\`\``
        : `### 今回の質問\n${userInput}`,
    },
  ];

  // プロンプト総量チェック
  const promptCheck = checkPromptLimit(messagesForAI, isAuthenticated);

  if (!promptCheck.valid) {
    throw new Error(
      `プロンプト総量が上限（${promptCheck.limit.toLocaleString()}文字）を超えています。現在: ${promptCheck.totalLength.toLocaleString()}文字`
    );
  }

  // ストリーミング生成
  let fullResponse = '';
  for await (const chunk of service.generateReviewStreaming(messagesForAI)) {
    fullResponse += chunk;
    // ストリーミングチャンクをコールバックで通知
    if (onStreamChunk) {
      onStreamChunk(chunk);
    }
  }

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
