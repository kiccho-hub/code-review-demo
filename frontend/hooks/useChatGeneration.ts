/**
 * チャット生成Hook
 *
 * モデル別（TinySwallow / GPT-4o）のメッセージ生成ロジックを提供
 * handleReviewとhandleSendMessageのビジネスロジックも提供
 * CodeReviewClientから生成ロジックとビジネスロジックを完全に分離
 */

import type { Session } from 'next-auth';
import { useCallback, useState } from 'react';
import type { Message } from '@/components/features/new';
import { isDevelopment } from '@/lib/config';
import { CHARACTER_LIMITS, MODEL_NAMES, type ModelName } from '@/lib/constants';
import {
  type CustomPerspective,
  getReviewPrompt,
  type ReviewPerspective,
} from '@/lib/prompts/reviewPrompts';
import { StreamParser } from '@/lib/services/streamParser';
import { getTinySwallowService } from '@/lib/services/tinyswallow';
import { detectLanguage } from '@/lib/utils/detectLanguage';

// 生成モード（レビューモード or チャットモード）
type GenerationMode = 'review' | 'chat';

// レビュー結果型（Phase 12: データ永続化）
export interface ReviewResult {
  code: string; // improvedCode
  content: string; // assistantメッセージのMarkdownレスポンス
  userMessage: Message; // Phase 12: DB保存用にuserMessageを返す
}

interface UseChatGenerationOptions {
  selectedModel: ModelName;
  session: Session | null;
  hasApiKey: boolean;
  canExecuteReview: boolean; // TinySwallow実行可否（useTinySwallowManagerから取得）
  isModelDownloaded: boolean; // TinySwallowダウンロード済みフラグ
  isInitializing: boolean; // TinySwallow初期化中フラグ
  onToast: (
    message: string,
    type: 'success' | 'error' | 'warning' | 'info'
  ) => void;
  onError?: (error: Error) => void;
  onStreamChunk?: (chunk: string) => void; // ストリーミング時のチャンクコールバック
}

export const useChatGeneration = ({
  selectedModel,
  session,
  hasApiKey,
  canExecuteReview,
  isModelDownloaded,
  isInitializing,
  onToast,
  onError,
  onStreamChunk,
}: UseChatGenerationOptions) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamParser] = useState(() => new StreamParser()); // StreamParserインスタンスを保持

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
            !!session,
            mode,
            perspective,
            onStreamChunk
          );
          setIsGenerating(false);

          return res;
        } else if (selectedModel === MODEL_NAMES.GPT4O) {
          // GPT-4o生成（SSEストリーミング対応）
          const res = await generateWithGPT4o(
            originalCode,
            userInput,
            language,
            mode,
            perspective,
            onStreamChunk
          );
          setIsGenerating(false);

          return res;
        }

        throw new Error('Unknown model');
      } catch (error: unknown) {
        setIsGenerating(false);
        onError?.(error as Error);
        throw error;
      }
    },
    [selectedModel, session, onError, onStreamChunk]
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

  /**
   * レビュー実行（レビューモード専用）
   *
   * @param originalCode - レビュー対象コード
   * @param language - プログラミング言語
   * @param perspective - レビュー観点
   * @param messages - 現在のメッセージ履歴
   * @param setMessages - メッセージ更新関数
   * @param setImprovedCode - Improved Code更新関数
   * @returns 生成されたアシスタントメッセージ、またはエラー時はnull
   */
  const handleReview = useCallback(
    async (
      originalCode: string,
      language: string | null,
      perspective: string,
      messages: Message[],
      setMessages: (
        messages: Message[] | ((prev: Message[]) => Message[])
      ) => void,
      setImprovedCode: (code: string) => void
    ): Promise<ReviewResult | null> => {
      // 入力検証
      if (!originalCode || originalCode.trim() === '') {
        onToast('コードを入力してください', 'warning');
        return null;
      }

      // TinySwallow実行可否チェック
      if (!canExecuteReview) {
        if (!isModelDownloaded) {
          onToast('TinySwallowをダウンロードしてください', 'warning');
        } else if (isInitializing) {
          onToast('TinySwallowを初期化中です。しばらくお待ちください', 'info');
        }
        return null;
      }

      // 言語検出
      const currentLanguage = language || (await detectLanguage(originalCode));
      const perspectiveKey = perspective as ReviewPerspective;

      // ユーザーメッセージを作成
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: `以下の${currentLanguage}コードをレビューしてください（観点: ${perspectiveKey}）`,
        code: originalCode, // Phase 12: user role = originalCode
        timestamp: new Date().toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        language: currentLanguage,
        review_perspective: perspectiveKey,
      };

      // ユーザーメッセージを追加
      const updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);

      // StreamParserをリセット
      streamParser.reset();

      try {
        onToast('レビューを開始しました', 'info');

        // GPT-4o専用の認証チェック
        if (selectedModel === MODEL_NAMES.GPT4O) {
          if (!session) {
            onToast('GPT-4oを使用するにはログインが必要です', 'error');
            return null;
          }

          if (!hasApiKey) {
            onToast(
              'OpenAI APIキーが登録されていません。設定ページでAPIキーを登録してください。',
              'error'
            );
            return null;
          }
        }

        // メッセージ生成
        const fullResponse = await generateMessage(
          originalCode,
          '',
          currentLanguage,
          'review',
          perspectiveKey
        );

        // パース結果を取得
        const result = streamParser.parseComplete(fullResponse);
        const content = result.content;
        const code = result.code;

        // アシスタントメッセージを作成
        const assistantMessage: Message = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: content,
          code: code || '', // Phase 12: assistant role = improvedCode
          modelName: selectedModel,
          timestamp: new Date().toLocaleTimeString('ja-JP', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          language: currentLanguage,
          review_perspective: perspectiveKey,
        };

        setMessages((prev) => [...prev, assistantMessage]);

        // Improved Codeの更新
        if (code) {
          setImprovedCode(code);
        }

        onToast('レビューが完了しました', 'success');

        // Phase 12: ReviewResult型で返す（DB保存用）
        return {
          code: code || '',
          content: content,
          userMessage: userMessage, // Phase 12: DB保存用にuserMessageを返す
        };
      } catch (_error) {
        onToast('レビュー中にエラーが発生しました', 'error');
        return null;
      }
    },
    [
      canExecuteReview,
      isModelDownloaded,
      isInitializing,
      selectedModel,
      session,
      hasApiKey,
      generateMessage,
      streamParser,
      onToast,
    ]
  );

  /**
   * チャットメッセージ送信（チャットモード専用）
   *
   * @param content - ユーザーのチャット入力
   * @param originalCode - Original Code
   * @param language - プログラミング言語
   * @param messages - 現在のメッセージ履歴
   * @param setMessages - メッセージ更新関数
   * @param setImprovedCode - Improved Code更新関数
   * @returns 生成されたアシスタントメッセージ、またはエラー時はnull
   */
  const handleSendMessage = useCallback(
    async (
      content: string,
      originalCode: string,
      language: string | null,
      messages: Message[],
      setMessages: (
        messages: Message[] | ((prev: Message[]) => Message[])
      ) => void,
      setImprovedCode: (code: string) => void
    ): Promise<ReviewResult | null> => {
      // 入力検証
      if (!content || content.trim() === '') {
        onToast('メッセージを入力してください', 'warning');
        return null;
      }

      // TinySwallow実行可否チェック
      if (!canExecuteReview) {
        if (!isModelDownloaded) {
          onToast('TinySwallowをダウンロードしてください', 'warning');
        } else if (isInitializing) {
          onToast('TinySwallowを初期化中です。しばらくお待ちください', 'info');
        }
        return null;
      }

      // ユーザーメッセージを作成
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: 'user',
        content,
        code: originalCode, // Phase 12: user role = originalCode
        timestamp: new Date().toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        language: language || 'javascript',
        review_perspective: undefined,
      };

      // ユーザーメッセージを追加
      const updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);

      // StreamParserをリセット
      streamParser.reset();

      try {
        onToast('レビューを開始しました', 'info');

        // GPT-4o専用の認証チェック
        if (selectedModel === MODEL_NAMES.GPT4O) {
          if (!session) {
            onToast('GPT-4oを使用するにはログインが必要です', 'error');
            return null;
          }

          if (!hasApiKey) {
            onToast(
              'OpenAI APIキーが登録されていません。設定ページでAPIキーを登録してください。',
              'error'
            );
            return null;
          }
        }

        // メッセージ生成
        const fullResponse = await generateMessage(
          originalCode,
          content,
          language || 'javascript',
          'chat'
        );

        // パース結果を取得
        const result = streamParser.parseComplete(fullResponse);
        const responseContent = result.content;
        const responseCode = result.code;

        // アシスタントメッセージを作成
        const newMessage: Message = {
          id: Date.now().toString(),
          role: 'assistant',
          content: responseContent,
          code: responseCode || '', // Phase 12: assistant role = improvedCode
          modelName: selectedModel,
          timestamp: new Date().toLocaleTimeString('ja-JP', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          language: language || 'javascript',
          review_perspective: undefined,
        };

        setMessages((prev) => [...prev, newMessage]);

        // Improved Codeの更新
        if (responseCode) {
          setImprovedCode(responseCode);
        }

        onToast('レビューが完了しました', 'success');

        // Phase 12: ReviewResult型で返す（DB保存用）
        return {
          code: responseCode || '',
          content: responseContent,
          userMessage: userMessage, // Phase 12: DB保存用にuserMessageを返す
        };
      } catch (_error) {
        onToast('レビュー中にエラーが発生しました', 'error');
        return null;
      }
    },
    [
      canExecuteReview,
      isModelDownloaded,
      isInitializing,
      selectedModel,
      session,
      hasApiKey,
      generateMessage,
      streamParser,
      onToast,
    ]
  );

  return {
    isGenerating,
    generateMessage,
    handleReview,
    handleSendMessage,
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

  // レビューモードの場合
  if (mode === 'review') {
    return `${taskDescription}

【レビュー指示】
${input}

【Original Code】
\`\`\`${language}
${originalCode}
\`\`\`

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
7. 「### CODE_END ###」はコードブロックに含めない`;
  }

  // Chatモードの場合
  return `あなたは優秀なコードレビュアーです。以下のOriginal Codeについて、質問に回答してください。

【質問】
${input}

【Original Code】
\`\`\`${language}
${originalCode}
\`\`\`

【回答ガイドライン】
1. 質問の指示（「5行で」「初心者向けに」等）を必ず守ること
2. 「解説」「説明」を求めている → 説明のみを記載
3. 「改善」「修正」を求めている → 説明 + 改善後のコード全文を記載

【出力形式】
### CONTENT_START ###
（質問に対する回答）
### CONTENT_END ###

### CODE_START ###
（改善コードがある場合のみ記載。コードブロック記号は使用しない）
### CODE_END ###`;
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

/**
 * GPT-4oでメッセージ生成（SSEストリーミング対応）
 *
 * @param originalCode - Original Code（現在のコードエディタの内容）
 * @param userInput - ユーザーの新しい入力（レビューモード時は未使用、チャットモード時は質問文）
 * @param language - プログラミング言語
 * @param mode - 生成モード（'review' | 'chat'）
 * @param perspective - レビュー観点（レビューモード時のみ必須）
 * @param onStreamChunk - ストリーミングチャンクコールバック
 * @returns 生成されたAIレスポンス全文
 */
async function generateWithGPT4o(
  originalCode: string,
  userInput: string,
  language: string,
  mode: GenerationMode,
  perspective: ReviewPerspective | CustomPerspective | undefined,
  onStreamChunk?: (chunk: string) => void
): Promise<string> {
  // 1. Next.jsプロキシ経由でバックエンドAPIにリクエスト送信
  const apiUrl = '/api/backend-proxy/v1/reviews/stream';

  // モードに応じてリクエストボディを構築
  const requestBody: {
    code: string;
    language: string;
    mode: 'review' | 'chat';
    perspective?: ReviewPerspective | CustomPerspective;
    input?: string;
  } = {
    code: originalCode,
    language,
    mode,
  };

  // reviewモードではperspectiveを含める
  if (mode === 'review' && perspective) {
    requestBody.perspective = perspective;
  }

  // chatモードではinputを含める
  if (mode === 'chat' && userInput) {
    requestBody.input = userInput;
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
  let fullResponse = '';

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      if (isDevelopment) {
        console.log('[GPT-4o] Stream completed');
      }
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
        return fullResponse;
      }

      try {
        const parsed = JSON.parse(data);

        // エラーメッセージの場合
        if (parsed.error) {
          if (isDevelopment) {
            console.error('[GPT-4o] Server error:', parsed.error);
          }
          throw new Error(parsed.error);
        }

        // コンテンツチャンクの場合
        if (parsed.content) {
          fullResponse += parsed.content;
          onStreamChunk?.(parsed.content);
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

  return fullResponse;
}
