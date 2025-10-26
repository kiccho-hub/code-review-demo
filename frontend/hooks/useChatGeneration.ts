/**
 * チャット生成Hook
 *
 * モデル別（TinySwallow / GPT-4o）のメッセージ生成ロジックを提供
 * CodeReviewClientから生成ロジックを分離し、再利用可能にする
 */

import type { Message } from '@/components/features/new';
import { CHARACTER_LIMITS, MODEL_NAMES, type ModelName } from '@/lib/constants';
import {
  getReviewPrompt,
  type CustomPerspective,
  type ReviewPerspective,
} from '@/lib/prompts/reviewPrompts';
import { getTinySwallowService } from '@/lib/services/tinyswallow';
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
   * @param originalCode - Original Code（現在のコードエディタの内容）
   * @param userInput - ユーザーの新しい入力（レビューモード時は未使用、チャットモード時は質問文）
   * @param language - プログラミング言語
   * @param mode - 生成モード（'review' | 'chat'）
   * @param perspective - レビュー観点（レビューモード時のみ必須）
   * @returns 生成されたAIレスポンス
   */
  const generateMessage = useCallback(
    async (
      originalCode: string,
      userInput: string,
      language: string,
      mode: GenerationMode,
      perspective?: ReviewPerspective | CustomPerspective
    ): Promise<string> => {
      setIsGenerating(true);

      try {
        if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
          // TinySwallow生成（ストリーミング対応）
          const res = await generateWithTinySwallow(
            originalCode,
            userInput,
            language,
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

        console.error('❌ generateMessage エラーが発生:', error);
        console.error('エラー詳細:', {
          message: error.message,
          stack: error.stack,
          name: error.name,
          selectedModel,
          mode,
        });

        onError?.(error);
        throw error;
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
 *
 * XML タグ構造による最適化済みプロンプトを使用
 *
 * @param originalCode - Original Code（現在のコードエディタの内容）
 * @param userInput - ユーザーの新しい入力（レビューモード時は未使用、チャットモード時は質問文）
 * @param language - プログラミング言語
 * @param isAuthenticated - 認証状態
 * @param mode - 生成モード（'review' | 'chat'）
 * @param perspective - レビュー観点（レビューモード時のみ必須）
 * @param onStreamChunk - ストリーミングチャンクコールバック
 * @returns 生成されたAIレスポンス全文
 */
async function generateWithTinySwallow(
  originalCode: string,
  userInput: string,
  language: string,
  isAuthenticated: boolean,
  mode: GenerationMode,
  perspective: ReviewPerspective | CustomPerspective | undefined,
  onStreamChunk?: (chunk: string) => void
): Promise<string> {
  const service = getTinySwallowService();

  // モード別入力を取得
  let input = '';
  if (mode === 'review') {
    // レビューモード: reviewPrompts.tsから観点別プロンプトを取得
    if (!perspective) {
      throw new Error('Review mode requires perspective parameter');
    }
    input = getReviewPrompt(perspective);
  } else {
    // チャットモード: userInputをそのまま使用
    input = userInput;
  }

  // テキストマーカー構造による統合プロンプトを構築
  const structuredPrompt = buildStructuredPrompt(
    mode,
    input,
    originalCode,
    language
  );

  // Prefilling用の接頭辞
  const prefillingPrefix = '### CONTENT_START ###\n';

  // AIリクエスト用のメッセージを準備（Prefilling対応）
  const messagesForAI = [
    {
      role: 'user' as const,
      content: structuredPrompt,
    },
    {
      role: 'assistant' as const,
      content: prefillingPrefix, // ← Prefilling: AIに代わって最初を記述
    },
  ];

  console.log(
    '###　messagesForAI　###',
    JSON.stringify(messagesForAI, null, 2)
  );

  // プロンプト総量チェック
  const promptCheck = checkPromptLimit(messagesForAI, isAuthenticated);

  if (!promptCheck.valid) {
    throw new Error(
      `プロンプト総量が上限（${promptCheck.limit.toLocaleString()}文字）を超えています。現在: ${promptCheck.totalLength.toLocaleString()}文字`
    );
  }

  // ストリーミング生成
  console.log('🚀 Starting WebLLM streaming generation...');
  let fullResponse: string;
  try {
    fullResponse = await service.generateReviewStreaming(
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
    console.log('✅ WebLLM streaming generation completed');
  } catch (error: any) {
    console.error('❌ WebLLM streaming generation failed:', error);
    console.error('エラー詳細:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
    });
    throw error;
  }

  // デバッグ: 最初の100文字を確認
  console.log(
    '🔍 fullResponse (first 100 chars):',
    fullResponse.substring(0, 100)
  );
  console.log(
    '🔍 Starts with prefix?',
    fullResponse.startsWith(prefillingPrefix)
  );

  // 重複チェック付き返却
  if (fullResponse.startsWith(prefillingPrefix)) {
    console.log('✅ Prefilling already included in response');
    return fullResponse;
  } else {
    console.log('⚠️ Prefilling NOT included, adding manually');
    return prefillingPrefix + fullResponse;
  }
}

/**
 * テキストマーカー構造による統合プロンプトを構築
 *
 * TinySwallow-1.5B向けの最適化:
 * - XMLタグではなくテキストマーカーを使用（小規模モデルで成功率100%）
 * - Few-Shot Learning（正しい出力例を提示）
 * - Prefilling対応（最初の数文字を事前記述）
 *
 * @param mode - 生成モード（'review' | 'chat'）
 * @param input - レビュー指示 or ユーザーの質問
 * @param originalCode - Original Code
 * @param language - プログラミング言語
 * @returns テキストマーカー構造化プロンプト
 */
function buildStructuredPrompt(
  mode: GenerationMode,
  input: string,
  originalCode: string,
  language: string
): string {
  const taskDescription =
    mode === 'review'
      ? '以下のレビュー指示に従って、Original Codeを分析してください。'
      : '以下のユーザーの質問に回答してください。';

  const exampleContent =
    mode === 'review'
      ? `# レビュー結果

## 📋 分析概要
変数名が不明瞭で可読性が低い。

## ❌ 問題点
- 変数名が1文字で意味不明

## ✅ 改善提案
- 変数名を説明的にする

## 🌟 良い点
- ロジックは正しい`
      : `ご質問ありがとうございます。

このコードの主な機能は、配列の要素を合計することです。`;

  const exampleCode =
    mode === 'review'
      ? `const calculateTotal = (items) => {
  return items.reduce((sum, item) => sum + item.price, 0);
};`
      : `const example = () => {
  console.log("Hello World");
};`;

  return `あなたは優秀なコードレビュアーです。

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【指示】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${taskDescription}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【タスク】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${input}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【Original Code】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
\`\`\`${language}
${originalCode}
\`\`\`

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【出力フォーマットの例】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
以下は正しい出力例です。この形式を厳密に守ってください。

### CONTENT_START ###
${exampleContent}
### CONTENT_END ###

### CODE_START ###
${exampleCode}
### CODE_END ###

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【重要なルール】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. 必ず「### CONTENT_START ###」で開始すること
2. CONTENT_END の後に必ず「### CODE_START ###」を記述すること
3. CODE セクションには Original Code を改善した完全なコード全文を記述すること
4. CODE セクションにコードブロック記号（\`\`\`）は絶対に使用しないこと
5. CODE セクションに説明文やコメントは含めないこと
6. 必ず「### CODE_END ###」で終了すること

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
【あなたのタスク】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
上記の例と同じフォーマットで、Original Code をレビューしてください。`;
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
