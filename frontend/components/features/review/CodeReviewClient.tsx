/**
 * コードレビュークライアントコンポーネント
 * /newと/history/[id]の両方で使用される共通コンポーネント
 */
'use client';

import { Box, styled } from '@mui/material';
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
import { useDeviceType } from '@/lib/constants/breakpoints';
import {
  getTinySwallowService,
  SYSTEM_PROMPT_REVIEW,
} from '@/lib/services/tinyswallow';
import { detectLanguage } from '@/lib/utils/detectLanguage';

interface CodeReviewClientProps {
  session: Session | null;
  hasApiKey: boolean;
  initialMessages?: Message[];
  sessionId?: string;
}
const mockHistorySessions = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    user_id: 'mock-user-id',
    title: 'React Hooksのエラーハンドリング改善',
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30分前
    updated_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    user_id: 'mock-user-id',
    title: 'TypeScript型定義の最適化',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2時間前
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    user_id: 'mock-user-id',
    title: 'APIエンドポイントのリファクタリング',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5時間前
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440004',
    user_id: 'mock-user-id',
    title: 'Zodスキーマのバリデーション強化',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1日前
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440005',
    user_id: 'mock-user-id',
    title: 'Next.js App Routerのキャッシュ戦略',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), // 2日前
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440006',
    user_id: 'mock-user-id',
    title: 'FastAPI依存性注入パターン改善',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(), // 3日前
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440007',
    user_id: 'mock-user-id',
    title: 'SQLAlchemy N+1問題の解消',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(), // 5日前
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440008',
    user_id: 'mock-user-id',
    title: 'Material-UI Themeカスタマイズ',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(), // 1週間前
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440009',
    user_id: 'mock-user-id',
    title: 'JWTトークンのリフレッシュロジック',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(), // 10日前
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
  },
  {
    id: '550e8400-e29b-41d4-a716-44665544000a',
    user_id: 'mock-user-id',
    title: 'Playwright E2Eテストの安定化',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(), // 2週間前
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
  },
];

// CodeReviewClientコンポーネント
const CodeReviewClient = ({
  session,
  hasApiKey,
  initialMessages = [],
  sessionId: _sessionId,
}: CodeReviewClientProps) => {
  // デバイスタイプ判定（統一されたブレークポイント）
  const { isMobile, canShowChat, isVerticalLayout } = useDeviceType();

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
        content: SYSTEM_PROMPT_REVIEW, // 常にレビューモード
        originalCode: '',
        improvedCode: '',
      },
    ];
  });
  const [selectedModel, setSelectedModel] = useState<ModelName>(
    MODEL_NAMES.TINYSWALLOW
  );
  const [isModelDownloaded, setIsModelDownloaded] = useState(false);
  const [isCheckingModel, setIsCheckingModel] = useState(true);
  const [isInitializing, setIsInitializing] = useState(false); // 初期化中フラグを追加

  // チャットエリアへのref（自動スクロール用）
  const chatAreaRef = useRef<HTMLDivElement>(null);

  // ネットワーク状態を監視
  const isOnline = useNetworkState();

  // Toast通知
  const { showToast } = useToast();

  // 認証状態の判定
  const isAuthenticated = !!session;

  // ストリーミングコンテンツ（一時データ）
  const [streamingContent, setStreamingContent] = useState<string>('');

  // 軽量スクロール関数（お手本アプリの実装を参考）
  const scrollToBottom = () => {
    if (chatAreaRef.current) {
      chatAreaRef.current.scrollTo({
        top: chatAreaRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  };

  // チャット生成Hook使用
  const { isGenerating, generateMessage, cleanup } = useChatGeneration({
    selectedModel,
    isAuthenticated,
    onError: (error) => {
      showToast(
        error.message || 'レビュー生成中にエラーが発生しました',
        'error'
      );
    },
    onStreamChunk: (chunk) => {
      // ストリーミング中のメッセージをリアルタイム更新（軽量）
      setStreamingContent((prev) => prev + chunk);
      // ストリーミング中も逐次スクロール（軽量実装）
      scrollToBottom();
    },
  });

  /**
   * TinySwallowモデルのダウンロード状態をチェックし、
   * ダウンロード済みの場合は自動的にエンジンを初期化
   */
  useEffect(() => {
    const checkAndInitializeModel = async () => {
      try {
        const service = getTinySwallowService();

        // モデルがダウンロード済みかチェック
        const isDownloaded = await service.isModelDownloaded();
        setIsModelDownloaded(isDownloaded);

        // ダウンロード済みの場合、エンジンを初期化
        if (isDownloaded) {
          setIsInitializing(true); // 初期化開始
          showToast('TinySwallowモデルを初期化中です...', 'info', {
            autoHideDuration: null, // 自動で消えないようにする
          });
          await service.initializeEngine();
          showToast('TinySwallowモデルの初期化が完了しました', 'success');
          setIsInitializing(false); // 初期化完了
        }
      } catch (error) {
        console.error('Error checking/initializing model:', error);
        setIsModelDownloaded(false);
        setIsInitializing(false); // エラー時も初期化フラグをリセット
        showToast('モデルの初期化に失敗しました', 'error');
      } finally {
        setIsCheckingModel(false);
      }
    };

    checkAndInitializeModel();
  }, []); // 空の依存配列 - マウント時に1回だけ実行

  /**
   * ページ遷移時のクリーンアップ
   * ストリーミング生成を停止し、状態をリセット
   */
  useEffect(() => {
    return () => {
      // useChatGenerationのクリーンアップ関数を呼び出す
      cleanup();
      // ストリーミングコンテンツをクリア
      setStreamingContent('');
    };
  }, [cleanup]);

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

  // TinySwallowダウンロード完了時の処理
  const handleDownloadComplete = () => {
    setIsModelDownloaded(true);
    showToast('TinySwallowのダウンロードが完了しました！', 'success');
  };

  /**
   * メッセージ送信処理
   */
  const handleSendMessage = async (content: string) => {
    // TinySwallow初期化チェック（送信制御）
    if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
      // モデル状態確認中または初期化中の場合
      if (isCheckingModel || isInitializing) {
        showToast('モデルを初期化中です。少々お待ちください。', 'info');
        return;
      }

      // モデル未ダウンロードの場合
      if (!isModelDownloaded) {
        showToast('TinySwallowモデルをダウンロードしてください。', 'warning');
        return;
      }

      // エンジン初期化状態をチェック
      try {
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
      originalCode: '',
      improvedCode: '',
      timestamp: new Date().toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    // ユーザーメッセージを追加
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    // スクロール（ユーザーメッセージ追加後）
    setTimeout(() => scrollToBottom(), 100);

    // 言語検出とメッセージ種別判定
    const language = await detectLanguage(content);
    const isFirstMessage = messages.length === 1; // システムプロンプトのみ = 最初のメッセージ

    // ストリーミングコンテンツリセット
    setStreamingContent('');

    try {
      // Hookで生成（ストリーミング対応）
      const fullResponse = await generateMessage(
        updatedMessages,
        content,
        language,
        isFirstMessage,
        'chat' // mode: チャットモード
      );

      // 完了後に確定したアシスタントメッセージを追加
      const finalAssistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: fullResponse,
        originalCode: '',
        improvedCode: '',
        timestamp: new Date().toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        modelName: selectedModel,
      };

      setMessages((currentMessages) => [
        ...currentMessages,
        finalAssistantMessage,
      ]);

      // 最終スクロール
      setTimeout(() => scrollToBottom(), 100);
    } catch (error: any) {
      console.error('Error in handleSendMessage:', error);
      showToast(error.message || 'エラーが発生しました', 'error');

      // エラー時もエラーメッセージをアシスタントメッセージとして追加
      const errorMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: `エラーが発生しました: ${error.message}`,
        originalCode: '',
        improvedCode: '',
        timestamp: new Date().toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        modelName: selectedModel,
        isAborted: true,
      };
      setMessages((currentMessages) => [...currentMessages, errorMessage]);
    } finally {
      // ストリーミングコンテンツをクリア
      setStreamingContent('');
    }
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
                onCopy={handleCopy}
                streamingContent={streamingContent}
                selectedModel={selectedModel}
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
            isInitializing={isInitializing} // 初期化フラグを渡す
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
