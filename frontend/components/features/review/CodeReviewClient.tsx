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
import { useEffect, useState } from 'react';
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
import { LAYOUT_CONSTANTS, MODEL_NAMES, type ModelName } from '@/lib/constants';
import { loadChatSession, saveChatSession } from '@/lib/storage/sessionStorage';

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
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelName>(
    MODEL_NAMES.TINYSWALLOW
  );
  const [reviewStyle, setReviewStyle] = useState<'review' | 'explain'>(
    'review'
  );
  const [isModelDownloaded, setIsModelDownloaded] = useState(false);
  const [isCheckingModel, setIsCheckingModel] = useState(true);

  // ネットワーク状態を監視
  const isOnline = useNetworkState();

  // Toast通知
  const { showToast } = useToast();

  // 認証状態の判定
  const isAuthenticated = !!session;

  // 初期ロード時にSessionStorageからセッションを復元（ゲストユーザーのみ）
  useEffect(() => {
    // ログインユーザーの場合は復元しない（initialMessagesを優先）
    if (isAuthenticated || initialMessages.length > 0) {
      return;
    }

    // ゲストユーザーの場合のみSessionStorageから復元
    const savedMessages = loadChatSession();
    if (savedMessages && savedMessages.length > 0) {
      // ChatMessage から Message 型に変換（timestampを文字列のまま保持）
      const restoredMessages: Message[] = savedMessages.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp, // ISO文字列のまま使用
        modelName: msg.modelName,
      }));
      setMessages(restoredMessages);
      console.log(
        '[CodeReviewClient] ✅ Restored messages from SessionStorage:',
        {
          count: restoredMessages.length,
        }
      );
    }
  }, [isAuthenticated, initialMessages]);

  // メッセージが更新されたらSessionStorageに保存（ゲストユーザーのみ）
  useEffect(() => {
    if (!isAuthenticated && messages.length > 0) {
      saveChatSession(messages);
    }
  }, [messages, isAuthenticated]);

  // TinySwallowモデルのダウンロード状態をチェック
  useEffect(() => {
    const checkModelStatus = async () => {
      try {
        const { getTinySwallowService } = await import(
          '@/lib/services/tinyswallow'
        );
        const service = getTinySwallowService();
        const isDownloaded = await service.isModelDownloaded();
        setIsModelDownloaded(isDownloaded);
      } catch (error) {
        console.error('Error checking model status:', error);
        setIsModelDownloaded(false);
      } finally {
        setIsCheckingModel(false);
      }
    };

    checkModelStatus();
  }, []);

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

  // レビュースタイル変更処理
  const handleReviewStyleChange = (style: 'review' | 'explain') => {
    setReviewStyle(style);
  };

  // TinySwallowダウンロード完了時の処理
  const handleDownloadComplete = () => {
    setIsModelDownloaded(true);
    showToast('TinySwallowのダウンロードが完了しました！', 'success');
  };

  // メッセージ送信処理
  const handleSendMessage = async (content: string) => {
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages([...messages, userMessage]);
    setIsGenerating(true);

    try {
      // TinySwallow選択時はTinySwallowServiceを使用
      if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
        const { getTinySwallowService } = await import(
          '@/lib/services/tinyswallow'
        );
        const service = getTinySwallowService();

        // システムプロンプトの構築（reviewとexplainで異なる詳細レベル）
        const systemPrompt =
          reviewStyle === 'review'
            ? `あなたは経験豊富な開発者です。以下のコードの概要をレビューしてください。

**レビュー観点**:
1. **目的**: このコードが何を実現しようとしているか
2. **処理内容**: どのような処理を行っているか（概要）
3. **ステップ**: 処理の流れを段階的に説明
4. **複雑な箇所**: 長い関数や複雑なロジックがあれば簡潔に解説
5. **改善提案**: より良い実装方法があれば提案

**注意**:
- 詳細なコード行ごとの解説は不要です
- 開発者向けの簡潔な概要を提供してください
- ユーザーは詳細が必要であれば追加で質問します

回答形式:
## 概要
[コードの目的と処理内容]

## 処理ステップ
1. [ステップ1]
2. [ステップ2]
...

## 改善提案
- [提案1]
- [提案2]
`
            : `あなたは優秀なプログラミング講師です。このコードを開発者だけでなく、プロダクトマネージャー（PM）も理解できるよう、**初心者にもわかりやすく詳細に解説**してください。

**解説内容**:
1. **コードの目的**: このコードが何をするものか、なぜ必要かを説明
2. **主要な処理**: ステップバイステップで詳細に説明
3. **使用している技術**: プログラミング言語の機能、構文、ライブラリの説明
4. **注意点**: 実行時の注意事項、前提条件、依存関係

**ペルソナ**:
- 技術に詳しくないPMにも理解できるよう、専門用語には補足説明を加えてください
- 初心者開発者が学習できるよう、コードの各部分の役割を詳しく説明してください

回答形式:
## コードの概要
[全体的な目的と背景]

## 詳細解説
### [セクション1タイトル]
[詳細な説明]

### [セクション2タイトル]
[詳細な説明]

## 技術的なポイント
- [ポイント1]
- [ポイント2]

## 注意点・前提条件
- [注意点1]
- [注意点2]
`;

        const chatMessages = [
          { role: 'system' as const, content: systemPrompt },
          { role: 'user' as const, content },
        ];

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
          for await (const chunk of service.generateStreaming(chatMessages)) {
            fullResponse += chunk;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantMessageId
                  ? { ...msg, content: fullResponse }
                  : msg
              )
            );
          }
        } finally {
          // ストリーミング完了後、必ず生成中フラグをfalseにする
          setIsGenerating(false);
        }
      } else {
        // TODO: GPT-4o API統合を実装
        showToast('GPT-4o機能は現在開発中です', 'info');
        setIsGenerating(false);
      }
    } catch (error) {
      console.error('Error generating review:', error);
      showToast('レビュー生成中にエラーが発生しました', 'error');
      setIsGenerating(false);
    }
  };

  // 生成停止処理
  const handleStopGenerating = async () => {
    setIsGenerating(false);
    console.log('[CodeReviewClient] 生成を停止します');

    // TinySwallow選択時のみ停止処理を実行
    if (selectedModel === MODEL_NAMES.TINYSWALLOW) {
      try {
        const { getTinySwallowService } = await import(
          '@/lib/services/tinyswallow'
        );
        const service = getTinySwallowService();
        service.stopGeneration();
        showToast('生成を停止しました', 'info');
      } catch (error) {
        console.error('[CodeReviewClient] Error stopping generation:', error);
      }
    }
  };

  // コピーボタン処理
  const handleCopy = () => {
    console.log('コピー処理');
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
          <ChatArea data-testid="chat-area">
            {messages.length === 0 ? (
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
  },
}));
