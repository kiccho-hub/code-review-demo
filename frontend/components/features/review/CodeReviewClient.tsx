/**
 * コードレビュークライアントコンポーネント
 *
 * 共通コンポーネント: /newと/history/[id]の両方で使用
 *
 * 使用箇所:
 * - /app/new/page.tsx - 新規コードレビューページ
 * - /app/history/[id]/page.tsx - 過去のレビュー詳細ページ
 *
 * Props:
 * - session: NextAuthセッション情報
 * - hasApiKey: OpenAI APIキー登録済みフラグ
 * - initialMessages: 初期メッセージ（履歴表示時のみ）
 * - sessionId: セッションID（履歴表示時のみ）
 *
 * 動作の違い:
 * - /new: initialMessages = [] (空の状態でスタート)
 * - /history/[id]: initialMessages = [過去のメッセージ] (SSRで初期表示)
 */
'use client';

import { Box, styled, useMediaQuery, useTheme } from '@mui/material';
import type { Session } from 'next-auth';
import { useEffect, useRef, useState } from 'react';
import {
  ApiKeyBanner,
  ChatMessages,
  EmptyState,
  InputArea,
  type Message,
  OfflineBanner,
} from '@/components/features/new';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import { useNetworkState } from '@/hooks/useNetworkState';
import { useToast } from '@/hooks/useToast';
import {
  CHARACTER_LIMITS,
  LAYOUT_CONSTANTS,
  MODEL_NAMES,
  type ModelName,
} from '@/lib/constants';
import {
  SYSTEM_PROMPT_REVIEW,
  SYSTEM_PROMPT_EXPLAIN,
} from '@/lib/services/tinyswallow';

// CodeReviewClientのProps
interface CodeReviewClientProps {
  session: Session | null;
  hasApiKey: boolean;
  // 履歴表示用の初期値（/history/[id]ページで使用）
  initialMessages?: Message[];
  sessionId?: string;
}

// モック履歴データ（10件）- history/[id]/page.tsxと完全同期
const mockHistorySessions = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    title: 'React Hooksのエラーハンドリング改善',
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30分前
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    title: 'TypeScript型定義の最適化',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2時間前
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    title: 'APIエンドポイントのリファクタリング',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5時間前
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440004',
    title: 'Zodスキーマのバリデーション強化',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1日前
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440005',
    title: 'Next.js App Routerのキャッシュ戦略',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), // 2日前
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440006',
    title: 'FastAPI依存性注入パターン改善',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(), // 3日前
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440007',
    title: 'SQLAlchemy N+1問題の解消',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(), // 5日前
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440008',
    title: 'Material-UI Themeカスタマイズ',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(), // 1週間前
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440009',
    title: 'JWTトークンのリフレッシュロジック',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(), // 10日前
  },
  {
    id: '550e8400-e29b-41d4-a716-44665544000a',
    title: 'Playwright E2Eテストの安定化',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(), // 2週間前
  },
];

// CodeReviewClientコンポーネント
const CodeReviewClient = ({
  session,
  hasApiKey,
  initialMessages = [],
  sessionId: _sessionId,
}: CodeReviewClientProps) => {
  // モバイル判定（md未満をモバイルとする）
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [isSidebarOpen, setIsSidebarOpen] = useState(!isMobile);
  // システムプロンプトを含むメッセージ配列で初期化
  const [messages, setMessages] = useState<Message[]>(() => {
    // 履歴表示時（initialMessagesがある場合）
    if (initialMessages.length > 0) {
      return initialMessages; // サーバーから取得した履歴をそのまま使用
    }

    // 新規会話時（システムプロンプトのみ）
    return [
      {
        id: 'system-prompt',
        role: 'system',
        content: SYSTEM_PROMPT_REVIEW, // 初期値: review
      },
    ];
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelName>(
    MODEL_NAMES.TINYSWALLOW
  );
  const [reviewStyle, setReviewStyle] = useState<'review' | 'explain'>(
    'review'
  );
  const [isModelDownloaded, setIsModelDownloaded] = useState(false);
  const [isCheckingModel, setIsCheckingModel] = useState(true);

  // チャットエリアへのref（自動スクロール用）
  const chatAreaRef = useRef<HTMLDivElement>(null);

  // ネットワーク状態を監視
  const isOnline = useNetworkState();

  // Toast通知
  const { showToast } = useToast();

  // 認証状態の判定
  const isAuthenticated = !!session;

  /**
   * TinySwallowモデルのダウンロード状態をチェックし、
   * ダウンロード済みの場合は自動的にエンジンを初期化
   *
   * 重要: 依存配列は空 - マウント時に1回だけ実行される
   * showToastは依存配列に含めなくてもクロージャで参照可能
   */
  useEffect(() => {
    console.log('=== useEffect for model initialization triggered ===');

    const checkAndInitializeModel = async () => {
      console.log('=== checkAndInitializeModel Start ===');
      try {
        const { getTinySwallowService } = await import(
          '@/lib/services/tinyswallow'
        );
        const service = getTinySwallowService();

        // モデルがダウンロード済みかチェック
        console.log('Checking if model is downloaded...');
        const isDownloaded = await service.isModelDownloaded();
        console.log('Model downloaded:', isDownloaded);
        setIsModelDownloaded(isDownloaded);

        // ダウンロード済みの場合、エンジンを初期化
        if (isDownloaded) {
          console.log('Model already downloaded. Initializing engine...');
          showToast('TinySwallowモデルを初期化中です...', 'info');

          await service.initializeEngine();

          console.log('Engine initialized successfully on page load');
          showToast('TinySwallowモデルの初期化が完了しました', 'success');
        }
      } catch (error) {
        console.error('Error checking/initializing model:', error);
        setIsModelDownloaded(false);
        showToast('モデルの初期化に失敗しました', 'error');
      } finally {
        setIsCheckingModel(false);
        console.log('=== checkAndInitializeModel End ===');
      }
    };

    checkAndInitializeModel();
    console.log('=== useEffect for model initialization completed ===');
  }, []); // 空の依存配列 - マウント時に1回だけ実行

  // Pattern 6: オフライン時にGPT-4oが選択されている場合、TinySwallowに自動切り替え + Toast通知
  useEffect(() => {
    if (!isOnline && selectedModel === MODEL_NAMES.GPT4O) {
      setSelectedModel(MODEL_NAMES.TINYSWALLOW);
      showToast(
        'オフラインのため、モデルをTinySwallowに切り替えました。',
        'info'
      );
    }
  }, [isOnline, selectedModel, showToast]);

  // 自動スクロール削除: 入力エリアを固定表示にするため

  // サイドバートグル
  const handleToggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // モデル変更処理
  const handleModelChange = (model: ModelName) => {
    // オフライン時はGPT-4oを選択不可
    if (!isOnline && model === MODEL_NAMES.GPT4O) {
      return;
    }
    setSelectedModel(model);
  };

  // レビュースタイル変更処理
  const handleReviewStyleChange = (style: 'review' | 'explain') => {
    setReviewStyle(style);

    // システムプロンプトを置き換え（常に配列の最初の要素）
    setMessages((prev) => {
      // 配列が空の場合（通常あり得ないが念のため）
      if (prev.length === 0) {
        return [
          {
            id: 'system-prompt',
            role: 'system',
            content:
              style === 'review' ? SYSTEM_PROMPT_REVIEW : SYSTEM_PROMPT_EXPLAIN,
          },
        ];
      }

      const newSystemPrompt: Message = {
        id: 'system-prompt',
        role: 'system',
        content:
          style === 'review' ? SYSTEM_PROMPT_REVIEW : SYSTEM_PROMPT_EXPLAIN,
      };

      // 最初の要素（システムプロンプト）を置き換え、残りは保持
      const updatedMessages = [newSystemPrompt, ...prev.slice(1)];

      return updatedMessages;
    });
  };

  // TinySwallowダウンロード完了時の処理
  const handleDownloadComplete = () => {
    setIsModelDownloaded(true);
    showToast('TinySwallowのダウンロードが完了しました！', 'success');
  };

  /**
   * プロンプト総量が制限を超えていないかチェック
   *
   * @param messages - 送信予定のメッセージ配列
   * @param isAuthenticated - 認証状態
   * @returns チェック結果 { valid: boolean, totalLength: number, limit: number }
   */
  const checkPromptLimit = (
    messages: Array<{ role: string; content: string }>,
    isAuthenticated: boolean
  ): { valid: boolean; totalLength: number; limit: number } => {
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
  };

  /**
   * メッセージ送信処理
   *
   * 会話履歴はメモリ上のstateのみで管理（永続化なし）
   * ログインユーザーの場合は将来的にDBに保存予定
   */
  const handleSendMessage = async (content: string) => {
    // TinySwallow初期化チェック（送信制御）
    if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
      // モデル状態確認中の場合
      if (isCheckingModel) {
        showToast('モデルの状態を確認中です。少々お待ちください。', 'info');
        return;
      }

      // モデル未ダウンロードの場合
      if (!isModelDownloaded) {
        showToast('TinySwallowモデルをダウンロードしてください。', 'warning');
        return;
      }

      // エンジン初期化状態をチェック
      try {
        const { getTinySwallowService } = await import(
          '@/lib/services/tinyswallow'
        );
        const service = getTinySwallowService();
        if (!service.isEngineInitialized()) {
          showToast('モデルを初期化中です。少々お待ちください。', 'info');
          return;
        }
      } catch (error) {
        showToast('モデルの初期化に失敗しました。', 'error');
        return;
      }
    }

    // ユーザーメッセージを作成
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    // メッセージ配列に追加
    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setIsGenerating(true);

    try {
      if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
        const { getTinySwallowService } = await import(
          '@/lib/services/tinyswallow'
        );
        const { detectLanguage } = await import('@/lib/utils/detectLanguage');

        const service = getTinySwallowService();
        const language = detectLanguage(content);

        /**
         * AIリクエスト用のメッセージを準備
         *
         * 会話コンテキスト管理:
         * - 最初のメッセージ: コード情報を含めた質問形式
         * - 2回目以降: ユーザーの質問をそのまま送信
         * - 過去の全メッセージを含めることで、AIが文脈を理解できる
         */
        const isFirstMessage = messages.length === 1; // システムプロンプトのみ = 最初のメッセージ

        // updatedMessages[0]がシステムプロンプトであることを明示的に確認
        const systemPrompt = updatedMessages[0];

        if (!systemPrompt || systemPrompt.role !== 'system') {
          throw new Error(
            'Invalid messages array: first message must be system prompt'
          );
        }

        // プロンプト生成: AIが履歴と今回の質問を明確に区別できるよう構造化
        // - 1回目: システムプロンプト + コード情報のみ
        // - 2回目以降: システムプロンプト + 会話履歴セクション（停止されたメッセージを除く） + 今回の質問セクション
        const messagesForAI = [
          // 1. システムプロンプト
          {
            role: 'system' as const,
            content: systemPrompt.content,
          },

          // 2. 会話履歴（2回目以降のみ、停止されたメッセージを除外）
          ...(updatedMessages.length > 2 // システムプロンプト + 新しい質問より多い場合
            ? [
                {
                  role: 'user' as const,
                  content: `### 会話履歴（参考）\n${updatedMessages
                    .slice(1, -1) // システムプロンプトと最新メッセージを除く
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
                }してください：\n\n\`\`\`${language}\n${content}\n\`\`\``
              : `### 今回の質問\n${content}`,
          },
        ];

        console.log('Messages for AI:', messagesForAI);
        console.log('messagesForAI.length:', messagesForAI.length);
        console.log(
          'Aborted messages filtered out:',
          updatedMessages.filter((msg) => msg.isAborted).length
        ); // デバッグ用

        // プロンプト総量チェック
        const promptCheck = checkPromptLimit(messagesForAI, isAuthenticated);

        if (!promptCheck.valid) {
          showToast(
            `プロンプト総量が上限（${promptCheck.limit.toLocaleString()}文字）を超えています。現在: ${promptCheck.totalLength.toLocaleString()}文字`,
            'error'
          );
          setIsGenerating(false);
          return; // 送信を中止
        }

        // ストリーミング生成
        let fullResponse = '';
        const assistantMessageId = `assistant-${Date.now()}`;

        // 仮のメッセージを追加（ストリーミング更新用）
        const tempMessage: Message = {
          id: assistantMessageId,
          role: 'assistant',
          content: '',
          timestamp: new Date().toLocaleTimeString('ja-JP', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          modelName: selectedModel,
        };
        setMessages((prev) => [...prev, tempMessage]);

        try {
          console.log('=== Starting streaming generation ===');
          // 会話履歴をプロンプトに含めて生成
          for await (const chunk of service.generateReviewStreaming(
            messagesForAI
          )) {
            fullResponse += chunk;
            // UI更新: ストリーミング中はリアルタイムに表示
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantMessageId
                  ? { ...msg, content: fullResponse }
                  : msg
              )
            );
          }

          console.log('=== Streaming generation loop completed ===');
          console.log('fullResponse length:', fullResponse.length);

          // ストリーミング完了後、メッセージを更新（DB保存は将来実装）
          setMessages((currentMessages) =>
            currentMessages.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, content: fullResponse }
                : msg
            )
          );
        } catch (error: any) {
          console.error('❌ Error generating review:', error);
          showToast('レビュー生成中にエラーが発生しました', 'error');
        } finally {
          // 必ず実行: 生成完了または停止後にisGeneratingをfalseに
          console.log('=== Finally block executed ===');
          setIsGenerating(false);
          console.log(
            '=== Generation completed/stopped, isGenerating set to false ==='
          );

          // 将来のDB保存実装時の注意:
          // - isAborted: false または undefined のメッセージのみDB保存
          // - isAborted: true のメッセージはDB保存対象外
          // 例: const messagesToSave = messages.filter(msg => !msg.isAborted && msg.role !== 'system');
        }
      } else {
        showToast('GPT-4o機能は現在開発中です', 'info');
        setIsGenerating(false);
      }
    } catch (error) {
      console.error('Error in handleSendMessage:', error);
      showToast('メッセージ送信中にエラーが発生しました', 'error');
      setIsGenerating(false);
    }
  };

  // 生成停止処理
  const handleStopGenerating = async () => {
    console.log('=== handleStopGenerating Start ===');
    console.log('isGenerating before stop:', isGenerating);

    // TinySwallow選択時のみ停止処理を実行
    if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
      try {
        const { getTinySwallowService } = await import(
          '@/lib/services/tinyswallow'
        );
        const service = getTinySwallowService();

        // ストリーミングを停止（エンジンは初期化しない）
        service.stopGeneration();
        console.log('Generation stopped successfully');
        showToast('生成を停止しました', 'info');
      } catch (error) {
        console.error('Error stopping generation:', error);
        showToast('生成停止時にエラーが発生しました', 'error');
      }
    }

    // 停止されたメッセージ（最後のassistantメッセージ）にisAbortedフラグを設定
    setMessages((prevMessages) => {
      const lastMessage = prevMessages[prevMessages.length - 1];

      // 最後のメッセージがassistantメッセージの場合、isAbortedフラグを設定
      if (lastMessage && lastMessage.role === 'assistant') {
        console.log(
          'Marking last assistant message as aborted:',
          lastMessage.id
        );
        return prevMessages.map((msg, index) =>
          index === prevMessages.length - 1 ? { ...msg, isAborted: true } : msg
        );
      }

      console.warn('No assistant message to mark as aborted');
      return prevMessages;
    });

    // 必ずisGeneratingをfalseに設定（正常終了と同じ処理）
    setIsGenerating(false);
    console.log('isGenerating after stop:', false);
    console.log('Stop handled as normal completion with isAborted flag');
    console.log('=== handleStopGenerating End ===');
  };

  // コピーボタン処理
  const handleCopy = () => {
    // TODO: クリップボードへのコピー実装
  };

  return (
    <PageContainer data-testid="new-page">
      {/* ヘッダー */}
      <Header
        user={session?.user}
        showSidebarToggle={true}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
      />

      {/* メインレイアウト */}
      <AppLayout>
        {/* サイドバー */}
        <Sidebar
          isOpen={isSidebarOpen}
          onToggle={handleToggleSidebar}
          isAuthenticated={isAuthenticated}
          recentSessions={session ? mockHistorySessions : undefined}
        />

        {/* メインコンテンツ */}
        <MainContent isSidebarOpen={isSidebarOpen}>
          {/* オフラインバナー（オフライン時のみ表示） */}
          {!isOnline && <OfflineBanner />}

          {/* APIキーバナー（認証済みかつAPIキー未登録かつオンライン時のみ表示） */}
          {isAuthenticated && !hasApiKey && isOnline && <ApiKeyBanner />}

          {/* チャットエリア */}
          <ChatArea ref={chatAreaRef} data-testid="chat-area">
            {messages.length === 1 ? ( // システムプロンプトのみ = 空の状態
              <EmptyState
                showDownloader={
                  !isModelDownloaded &&
                  !isCheckingModel &&
                  selectedModel === MODEL_NAMES.TINYSWALLOW
                }
                onDownloadComplete={handleDownloadComplete}
              />
            ) : (
              <ChatMessages
                messages={messages}
                session={session}
                isGenerating={isGenerating}
                reviewStyle={reviewStyle}
                onCopy={handleCopy}
              />
            )}
          </ChatArea>

          {/* 入力エリア（常に表示） */}
          <InputArea
            onSend={handleSendMessage}
            isGenerating={isGenerating}
            isAuthenticated={isAuthenticated}
            hasApiKey={hasApiKey}
            isOnline={isOnline}
            selectedModel={selectedModel}
            onModelChange={handleModelChange}
            reviewStyle={reviewStyle}
            onReviewStyleChange={handleReviewStyleChange}
            onStopGenerating={handleStopGenerating}
          />
        </MainContent>
      </AppLayout>
    </PageContainer>
  );
};

export default CodeReviewClient;

// Styled Components

const PageContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
  margin: 0,
});

const AppLayout = styled(Box)({
  display: 'flex',
  flex: 1,
  overflow: 'hidden',
  marginTop: '64px',
});

const MainContent = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isSidebarOpen',
})<{ isSidebarOpen: boolean }>(({ theme, isSidebarOpen }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  backgroundColor: theme.palette.grey[50],
  transition: 'margin-left 0.3s ease',
  marginLeft: isSidebarOpen ? '280px' : '0',

  [theme.breakpoints.down('sm')]: {
    marginLeft: 0,
  },
}));

const ChatArea = styled(Box)(({ theme }) => ({
  flex: 1,
  overflowY: 'auto',
  padding: theme.spacing(2, 3, 3, 3), // デスクトップ: 24px
  paddingBottom: '180px', // 入力エリアのスペース確保（固定表示のため）
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2.5),

  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(
      2,
      LAYOUT_CONSTANTS.CHAT_AREA_PADDING.xs / 8,
      3,
      LAYOUT_CONSTANTS.CHAT_AREA_PADDING.xs / 8
    ), // モバイル: 8px（左右のみ）
    paddingBottom: '200px', // モバイル用の入力エリアスペース
  },
}));
