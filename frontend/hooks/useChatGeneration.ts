/**
 * チャット生成Hook
 *
 * モデル別（TinySwallow / GPT-4o）のメッセージ生成ロジックを提供
 * CodeReviewClientから生成ロジックを分離し、再利用可能にする
 */

import type { Message } from '@/components/features/new';
import { CHARACTER_LIMITS, MODEL_NAMES, type ModelName } from '@/lib/constants';
import {
  OUTPUT_FORMAT,
  RESPONSE_INSTRUCTION,
} from '@/lib/prompts/commonPrompts';
import {
  getReviewPrompt,
  type CustomPerspective,
  type ReviewPerspective,
} from '@/lib/prompts/reviewPrompts';
import {
  getTinySwallowService,
  SYSTEM_PROMPT_REVIEW,
} from '@/lib/services/tinyswallow';
import { useCallback, useState } from 'react';

// 生成モード（レビューモード or チャットモード）
type GenerationMode = 'review' | 'chat';

interface UseChatGenerationOptions {
  selectedModel: ModelName;
  isAuthenticated: boolean;
  onError?: (error: Error) => void;
  onStreamChunk?: (chunk: string) => void; // ストリーミング時のチャンクコールバック
}

export const useChatGeneration = ({
  selectedModel,
  isAuthenticated,
  onError,
  onStreamChunk,
}: UseChatGenerationOptions) => {
  const [isGenerating, setIsGenerating] = useState(false);

  /**
   * メッセージ生成（ストリーミング対応）
   *
   * @param messages - 会話履歴を含む全メッセージ
   * @param userInput - ユーザーの新しい入力（レビューモード時はOriginal Code、チャットモード時は質問文）
   * @param language - プログラミング言語
   * @param isFirstMessage - 最初のメッセージかどうか
   * @param mode - 生成モード（'review' | 'chat'）
   * @param perspective - レビュー観点（レビューモード時のみ必須）
   * @returns 生成されたAIレスポンス
   */
  const generateMessage = useCallback(
    async (
      messages: Message[],
      userInput: string,
      language: string,
      isFirstMessage: boolean,
      mode: GenerationMode,
      perspective?: ReviewPerspective | CustomPerspective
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
            isAuthenticated,
            mode,
            perspective,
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
    [selectedModel, isAuthenticated, onError, onStreamChunk]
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
  isAuthenticated: boolean,
  mode: GenerationMode,
  perspective: ReviewPerspective | CustomPerspective | undefined,
  onStreamChunk?: (chunk: string) => void
): Promise<string> {
  const service = getTinySwallowService();

  // プロンプト構築
  const systemPrompt = SYSTEM_PROMPT_REVIEW;

  // モード別プロンプトを取得
  let modeSpecificPrompt = '';
  if (mode === 'review') {
    // レビューモード: reviewPrompts.tsから観点別プロンプトを取得
    if (!perspective) {
      throw new Error('Review mode requires perspective parameter');
    }
    modeSpecificPrompt = getReviewPrompt(perspective);
  } else {
    // チャットモード: userInputをそのまま使用（ユーザーの質問）
    modeSpecificPrompt = userInput;
  }

  // Original Codeを取得
  let originalCode = '';
  if (mode === 'review') {
    // レビューモード: userInputがOriginal Code
    originalCode = userInput;
  } else {
    // チャットモード: 会話履歴から最初のユーザーメッセージ内のOriginal Codeを抽出
    originalCode = getOriginalCodeFromMessages(messages);
  }

  // ユーザープロンプトを構築
  const userPrompt = buildUserPrompt(
    modeSpecificPrompt,
    originalCode,
    language,
    isFirstMessage,
    messages
  );

  // AIリクエスト用のメッセージを準備
  const messagesForAI = [
    // 1. システムプロンプト
    {
      role: 'system' as const,
      content: systemPrompt,
    },

    // 2. ユーザープロンプト（モード別プロンプト + Original Code + 出力フォーマット）
    {
      role: 'user' as const,
      content: userPrompt,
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
  const fullResponse = await service.generateReviewStreaming(
    messagesForAI,
    (chunk) => {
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
 * ユーザープロンプトを構築（モード別プロンプト + Original Code + 出力フォーマット + 会話履歴）
 */
function buildUserPrompt(
  modeSpecificPrompt: string,
  originalCode: string,
  language: string,
  isFirstMessage: boolean,
  messages: Message[]
): string {
  // 会話履歴セクション（2回目以降のみ）
  const conversationHistory =
    !isFirstMessage && messages.length > 1
      ? `===== 会話履歴（参考情報） =====
${messages
  .slice(1) // 最初のユーザーメッセージを除く
  .filter((msg) => !msg.isAborted) // 停止されたメッセージを除外
  .map(
    (msg) => `[${msg.role === 'user' ? 'ユーザー' : 'あなた'}]: ${msg.content}`
  )
  .join('\n\n')}

`
      : '';

  // 今回の質問セクション
  const currentQuestion = `===== 今回の質問 =====
${modeSpecificPrompt}

`;

  // Original Codeセクション
  const originalCodeSection = `===== Original Code =====
\`\`\`${language}
${originalCode}
\`\`\`

`;

  // 出力フォーマットセクション
  const outputFormat = OUTPUT_FORMAT;

  // 回答方法の指示（会話履歴がある場合のみ）
  const responseInstruction = !isFirstMessage ? RESPONSE_INSTRUCTION : '';

  // 全セクションを結合
  return `${conversationHistory}${currentQuestion}${originalCodeSection}${outputFormat}${responseInstruction}`;
}

/**
 * 会話履歴から最初のユーザーメッセージ内のOriginal Codeを抽出
 * チャットモード時に使用
 */
function getOriginalCodeFromMessages(messages: Message[]): string {
  // 最初のユーザーメッセージを取得
  const firstUserMessage = messages.find((msg) => msg.role === 'user');

  if (!firstUserMessage) {
    return '';
  }

  // コードブロックを正規表現で抽出（```language ... ```）
  const codeBlockRegex = /```[\w-]*\n([\s\S]*?)\n```/;
  const match = firstUserMessage.content.match(codeBlockRegex);

  if (match && match[1]) {
    return match[1].trim();
  }

  // コードブロックがない場合はメッセージ全体を返す
  return firstUserMessage.content;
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
