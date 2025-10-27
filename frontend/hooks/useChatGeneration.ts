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

  // AIリクエスト用のメッセージを準備
  // WebLLMは最後のメッセージがuserまたはtoolロールである必要があるため、
  // assistantロールのprefillingメッセージは含めない
  const messagesForAI = [
    {
      role: 'user' as const,
      content: structuredPrompt,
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
  try {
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
  } catch (error: any) {
    throw error;
  }
}

/**
 * シンプルで明確なプロンプトを構築
 *
 * TinySwallow-1.5B向けの最適化:
 * - 装飾的な区切り線を削除（ノイズ削減）
 * - コード例を削除（例による間接的な指定を避ける）
 * - 出力形式を明示的に指定
 *
 * @param mode - 生成モード（'review' | 'chat'）
 * @param input - レビュー指示 or ユーザーの質問
 * @param originalCode - Original Code
 * @param language - プログラミング言語
 * @returns シンプルな構造化プロンプト
 */
function buildStructuredPrompt(
  mode: GenerationMode,
  input: string,
  originalCode: string,
  language: string
): string {
  const taskDescription =
    mode === 'review'
      ? 'あなたは優秀なコードレビュアーです。以下のOriginal Codeを分析してレビューしてください。'
      : 'あなたは優秀なコードレビュアーです。以下のOriginal Codeに関する質問に回答してください。';

  // モード別の出力形式
  const outputFormat =
    mode === 'review'
      ? `

【出力形式】
以下の形式で出力してください:

### CONTENT_START ###
## 📋 分析概要
（コード全体の簡潔な評価を1-2文で記載）

## ❌ 問題点
- （問題点を箇条書きで列挙）

## ✅ 改善提案
- （具体的な改善方法を箇条書きで提案）

## 🌟 良い点
- （コードの優れている点を箇条書きで記載）
### CONTENT_END ###

### CODE_START ###
（Original Codeの改善後のコード全文をここに記載。必ずコードを省略しないこと。）
### CODE_END ###

【重要なルール】
1. 必ず「### CONTENT_START ###」で開始する
2. レビュー本文の後に「### CONTENT_END ###」を記述する
3. 必ず「### CODE_START ###」を記述する
4. CODEセクションにはコードのみを記載（説明文は含めない）
5. CODEセクションにコードブロック記号（\`\`\`）は絶対に使用しないこと
   - 悪い例: \`\`\`javascript コード \`\`\`
   - 良い例: コードのみを直接記載
6. 必ず「### CODE_END ###」で終了する
`
      : `

【出力形式のガイドライン】
以下の形式を使用することで、回答が適切に表示されます:

### CONTENT_START ###
（Original Codeに関するユーザーの質問に対する回答をここに記載）
### CONTENT_END ###

（コードの改善・修正が求められた場合のみ、以下を追加）
### CODE_START ###
（Original Codeの改善後のコード全文をここに記載。必ずコードを省略せず、完全なコードを記載すること）
### CODE_END ###

【重要なルール】
1. ユーザーの質問の指示（「5行で」「初心者向けに」「3つのポイントで」など）を最優先で守ること
2. 質問が「解説」「説明」を求めている場合は、CODEセクションを出力しないこと
3. 質問が「改善」「修正」「リファクタリング」を求めている場合のみ、CODEセクションを出力すること
4. 回答は「### CONTENT_START ###」と「### CONTENT_END ###」で囲むこと
5. CODEセクションには純粋なコードのみを記載（説明文やコメントは含めない）
6. CODEセクションにコードブロック記号（\`\`\`）は使用しないこと
`;

  // モード別のセクション名
  const sectionLabel = mode === 'review' ? '【レビュー指示】' : '【質問内容】';

  return `${taskDescription}

${sectionLabel}
${input}

【Original Code】
\`\`\`${language}
${originalCode}
\`\`\`

${outputFormat}`;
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
