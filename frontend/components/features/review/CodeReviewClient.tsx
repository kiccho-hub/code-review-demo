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
import { useChatGeneration } from '@/hooks/useChatGeneration';
import { useNetworkState } from '@/hooks/useNetworkState';
import { useToast } from '@/hooks/useToast';
import { LAYOUT_CONSTANTS, MODEL_NAMES, type ModelName } from '@/lib/constants';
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

  // ストリーミング更新用のメッセージID ref
  const streamingMessageIdRef = useRef<string | null>(null);

  // チャット生成Hookを使用
  const { isGenerating, generateMessage, stopGeneration } = useChatGeneration({
    selectedModel,
    reviewStyle,
    isAuthenticated,
    onError: (error) => {
      showToast(
        error.message || 'レビュー生成中にエラーが発生しました',
        'error'
      );
    },
    onStreamChunk: (chunk) => {
      // ストリーミング中のメッセージをリアルタイム更新
      if (streamingMessageIdRef.current) {
        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.id === streamingMessageIdRef.current) {
              return { ...msg, content: msg.content + chunk };
            }
            return msg;
          })
        );
      }
    },
  });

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
   * メッセージ送信処理
   *
   * チャット生成ロジックはuseChatGenerationに移譲
   * UI制御のみに専念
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

    // 言語検出とメッセージ種別判定
    const { detectLanguage } = await import('@/lib/utils/detectLanguage');
    const language = detectLanguage(content);
    const isFirstMessage = messages.length === 1; // システムプロンプトのみ = 最初のメッセージ

    // 仮のアシスタントメッセージを追加
    const assistantMessageId = `assistant-${Date.now()}`;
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

    // ストリーミング更新用にIDをrefに保存
    streamingMessageIdRef.current = assistantMessageId;

    try {
      // Hookで生成（ストリーミング対応）
      const fullResponse = await generateMessage(
        updatedMessages,
        content,
        language,
        isFirstMessage
      );

      // 最終メッセージを更新（完全なレスポンスで確定）
      setMessages((currentMessages) =>
        currentMessages.map((msg) =>
          msg.id === assistantMessageId
            ? { ...msg, content: fullResponse }
            : msg
        )
      );
    } catch (error: any) {
      console.error('Error in handleSendMessage:', error);
      // エラーメッセージを削除
      setMessages((currentMessages) =>
        currentMessages.filter((msg) => msg.id !== assistantMessageId)
      );
    } finally {
      // ストリーミング完了後、refをクリア
      streamingMessageIdRef.current = null;
    }
  };

  // 生成停止処理
  const handleStopGenerating = async () => {
    // Hookの停止関数を使用
    await stopGeneration();

    // 停止されたメッセージ（最後のassistantメッセージ）にisAbortedフラグを設定
    setMessages((prevMessages) => {
      const lastMessage = prevMessages[prevMessages.length - 1];

      // 最後のメッセージがassistantメッセージの場合、isAbortedフラグを設定
      if (lastMessage?.role === 'assistant') {
        return prevMessages.map((msg, index) =>
          index === prevMessages.length - 1 ? { ...msg, isAborted: true } : msg
        );
      }

      return prevMessages;
    });

    showToast('生成を停止しました', 'info');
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
