'use client';

import { Box, styled } from '@mui/material';
import { useState } from 'react';
import type { Session } from 'next-auth';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import ModelSelector from '@/components/features/ModelSelector';
import ReviewResult from '@/components/features/ReviewResult';
import CodeInput from '@/components/features/CodeInput';

// メッセージの型定義
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelName?: string;
}

// NewPageClientのProps
interface NewPageClientProps {
  session: Session | null;
}

// NewPageClientコンポーネント
const NewPageClient = ({ session }: NewPageClientProps) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // 認証状態とAPIキー状態の判定
  const isAuthenticated = !!session;
  const hasApiKey = session?.user?.hasApiKey ?? false; // セッションからAPIキー登録状態を取得

  // サイドバートグル
  const handleToggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // メッセージ送信処理（モック）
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

    // モック: 1.5秒後にAIレスポンスを追加
    setTimeout(() => {
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: `このコードは基本的な機能を正しく実装していますが、いくつかの改善点があります。

#### 🔍 主な改善点

- **reduceメソッドの活用:** \`for\`ループの代わりに\`reduce\`を使用することで、より簡潔で関数型プログラミングらしいコードになります。
- **エラーハンドリング:** 空の配列や不正なデータに対する処理を追加すべきです。
- **型チェック:** TypeScriptを使用するか、ランタイムでの型検証を追加することをお勧めします。

#### ✨ 改善例

\`\`\`javascript
function calculateTotal(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return 0;
  }

  return items.reduce((total, item) => {
    const price = Number(item?.price) || 0;
    const quantity = Number(item?.quantity) || 0;
    return total + (price * quantity);
  }, 0);
}
\`\`\`

この実装により、エラーハンドリングとパフォーマンスの両方が改善されます。`,
        timestamp: new Date().toLocaleTimeString('ja-JP', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        modelName: 'TinySwallow-1.5B',
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setIsGenerating(false);
    }, 1500);
  };

  // 生成停止処理
  const handleStopGenerating = () => {
    setIsGenerating(false);
    console.log('生成を停止しました');
  };

  // コピーボタン処理
  const handleCopy = () => {
    console.log('コピー処理');
  };

  // 再生成ボタン処理
  const handleRegenerate = () => {
    console.log('再生成処理');
  };

  return (
    <PageContainer data-testid="new-page">
      {/* ヘッダー（統一されたHeaderコンポーネントを使用） */}
      <Header
        user={session?.user}
        showSidebarToggle={true}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
      />

      {/* メインレイアウト */}
      <AppLayout>
        {/* サイドバー */}
        <Sidebar isOpen={isSidebarOpen} onToggle={handleToggleSidebar} />

        {/* メインコンテンツ */}
        <MainContent isSidebarOpen={isSidebarOpen}>
          {/* バナー（APIキー未登録時のみ表示） */}
          {!hasApiKey && (
            <Banner data-testid="api-key-banner">
              <BannerContent>
                <BannerIcon>⚡</BannerIcon>
                <BannerText>
                  GPT-4oを有効化して、より高度なコードレビューを受けましょう
                </BannerText>
              </BannerContent>
              <BannerButton
                href="/settings"
                data-testid="register-api-key-button"
              >
                APIキーを登録する
              </BannerButton>
            </Banner>
          )}

          {/* チャットエリア */}
          <ChatArea data-testid="chat-area">
            {messages.length === 0 ? (
              // 初期状態（空状態）
              <EmptyState>
                <EmptyIcon>💬</EmptyIcon>
                <EmptyTitle>コードレビューを始めましょう</EmptyTitle>
                <EmptyDescription>
                  コードと質問を入力すると、AIがレビューやアドバイスを提供します。何度でも質問を続けて、理解を深めることができます。
                </EmptyDescription>
              </EmptyState>
            ) : (
              // メッセージ表示
              <>
                {messages.map((message) =>
                  message.role === 'user' ? (
                    <UserMessage key={message.id}>
                      <UserAvatar>
                        {session?.user?.name?.substring(0, 2).toUpperCase() ||
                          'YK'}
                      </UserAvatar>
                      <UserMessageContent>
                        <UserMessageBubble>
                          <pre>{message.content}</pre>
                        </UserMessageBubble>
                        <MessageMeta>
                          <span>{message.timestamp}</span>
                        </MessageMeta>
                      </UserMessageContent>
                    </UserMessage>
                  ) : (
                    <ReviewResult
                      key={message.id}
                      content={message.content}
                      modelName={message.modelName || 'TinySwallow-1.5B'}
                      timestamp={message.timestamp}
                      onCopy={handleCopy}
                      onRegenerate={handleRegenerate}
                    />
                  )
                )}

                {/* 生成中インジケーター */}
                {isGenerating && (
                  <StreamingMessage>
                    <StreamingAvatar>
                      <SparklesIcon />
                    </StreamingAvatar>
                    <StreamingIndicator>
                      <StreamingDots>
                        <StreamingDot />
                        <StreamingDot />
                        <StreamingDot />
                      </StreamingDots>
                      <StreamingText>生成中...</StreamingText>
                    </StreamingIndicator>
                  </StreamingMessage>
                )}
              </>
            )}
          </ChatArea>

          {/* 入力エリア */}
          <InputArea>
            <InputContainer>
              {/* 入力フィールド */}
              <CodeInput
                onSend={handleSendMessage}
                isGenerating={isGenerating}
                isAuthenticated={isAuthenticated}
                onStopGenerating={handleStopGenerating}
              />

              {/* モデル選択とヘルプテキスト（FlexBetween配置） */}
              <InputFooterRow>
                <ModelSelectorWrapper>
                  <SettingLabel>モデル:</SettingLabel>
                  <ModelSelector />
                </ModelSelectorWrapper>

                <InputHelp>
                  💡 コードと質問を入力して、継続的に対話できます
                </InputHelp>
              </InputFooterRow>
            </InputContainer>
          </InputArea>
        </MainContent>
      </AppLayout>
    </PageContainer>
  );
};

export default NewPageClient;

// アイコンSVGコンポーネント

const SparklesIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 22.5l-.394-1.933a2.25 2.25 0 00-1.423-1.423L12.75 18.75l1.933-.394a2.25 2.25 0 001.423-1.423l.394-1.933.394 1.933a2.25 2.25 0 001.423 1.423l1.933.394-1.933.394a2.25 2.25 0 00-1.423 1.423z" />
  </svg>
);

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
  marginTop: '64px', // Headerの高さ分のマージンを追加（固定ヘッダー対応）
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
  marginLeft: isSidebarOpen ? '280px' : '0', // サイドバーの幅分マージン（固定サイドバー対応）

  [theme.breakpoints.down('sm')]: {
    marginLeft: 0, // モバイルではマージン不要
  },
}));

const Banner = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5, 3),
  background: `linear-gradient(90deg, ${theme.palette.warning.light} 0%, #FEF3C7 100%)`,
  borderBottom: `1px solid ${theme.palette.warning.main}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(2),
}));

const BannerContent = styled(Box)(({ theme}) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
}));

const BannerIcon = styled('span')({
  fontSize: '1.25rem',
});

const BannerText = styled('span')(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.text.secondary,
}));

const BannerButton = styled('a')(({ theme }) => ({
  padding: theme.spacing(1, 2),
  backgroundColor: theme.palette.warning.main,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  fontSize: '0.875rem',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'background-color 0.2s ease',
  whiteSpace: 'nowrap',
  textDecoration: 'none',
  display: 'inline-block',

  '&:hover': {
    backgroundColor: theme.palette.warning.dark,
  },
}));

const ChatArea = styled(Box)(({ theme }) => ({
  flex: 1,
  overflowY: 'auto',
  padding: theme.spacing(3),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2.5),
}));

const EmptyState = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  padding: theme.spacing(4),
}));

const EmptyIcon = styled('div')({
  fontSize: '64px',
  marginBottom: '16px',
});

const EmptyTitle = styled('h2')(({ theme }) => ({
  fontSize: '1.875rem',
  fontWeight: 700,
  color: theme.palette.text.primary,
  marginBottom: '8px',
}));

const EmptyDescription = styled('p')(({ theme }) => ({
  fontSize: '1rem',
  color: theme.palette.text.secondary,
  lineHeight: 1.6,
  maxWidth: '500px',
}));

const UserMessage = styled(Box)({
  display: 'flex',
  gap: '12px',
  maxWidth: '75%',
  alignSelf: 'flex-end',
  flexDirection: 'row-reverse',
  animation: 'fadeIn 0.3s ease-in-out',

  '@keyframes fadeIn': {
    from: {
      opacity: 0,
      transform: 'translateY(10px)',
    },
    to: {
      opacity: 1,
      transform: 'translateY(0)',
    },
  },
});

const UserAvatar = styled(Box)({
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  backgroundColor: '#3B82F6',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 600,
  fontSize: '0.875rem',
  color: 'white',
  flexShrink: 0,
});

const UserMessageContent = styled(Box)({
  flex: 1,
});

const UserMessageBubble = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2, 2.5),
  borderRadius: '16px',
  fontSize: '1rem',
  lineHeight: 1.6,
  backgroundColor: '#2563EB', // より柔らかい青 (Tailwind blue-600相当)
  color: 'white',
  borderBottomRightRadius: '8px',

  '& pre': {
    backgroundColor: 'rgba(255, 255, 255, 0.15)', // より透明度を高く、白ベースに
    color: 'white',
    padding: theme.spacing(1.5),
    borderRadius: '8px',
    overflow: 'auto',
    margin: theme.spacing(1.5, 0),
    fontFamily: 'monospace',
    fontSize: '14px',
    lineHeight: 1.6,
    border: '1px solid rgba(255, 255, 255, 0.2)', // 境界線を追加して視認性向上
  },
}));

const MessageMeta = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginTop: theme.spacing(1),
  fontSize: '0.75rem',
  color: theme.palette.grey[600],
}));

const StreamingMessage = styled(Box)({
  display: 'flex',
  gap: '12px',
  alignSelf: 'flex-start',
  maxWidth: '75%',
});

const StreamingAvatar = styled(Box)(({ theme }) => ({
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '1.125rem',
  boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)',
  flexShrink: 0,

  '& svg': {
    width: '20px',
    height: '20px',
    filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1))',
  },
}));

const StreamingIndicator = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(1.5, 2),
  backgroundColor: 'white',
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: '16px',
}));

const StreamingDots = styled(Box)({
  display: 'flex',
  gap: '4px',
});

const StreamingDot = styled('div')(({ theme }) => ({
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: theme.palette.primary.main,
  animation: 'pulse 1.4s infinite ease-in-out both',

  '&:nth-of-type(1)': {
    animationDelay: '-0.32s',
  },

  '&:nth-of-type(2)': {
    animationDelay: '-0.16s',
  },

  '@keyframes pulse': {
    '0%, 80%, 100%': {
      opacity: 0.3,
      transform: 'scale(0.8)',
    },
    '40%': {
      opacity: 1,
      transform: 'scale(1)',
    },
  },
}));

const StreamingText = styled('span')(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.text.secondary,
}));

const InputArea = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderTop: `1px solid ${theme.palette.grey[300]}`,
  paddingTop: theme.spacing(2),
  paddingBottom: theme.spacing(2),
  paddingLeft: '64px', // Desktop: 64px
  paddingRight: '64px',

  [theme.breakpoints.down('md')]: {
    paddingLeft: '32px', // タブレット: 32px
    paddingRight: '32px',
  },

  [theme.breakpoints.down('sm')]: {
    paddingLeft: '16px', // モバイル: 16px
    paddingRight: '16px',
  },
}));

const InputContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
});

const InputFooterRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between', // FlexBetween配置
  gap: theme.spacing(2),

  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
}));

const ModelSelectorWrapper = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

const SettingLabel = styled('span')(({ theme }) => ({
  fontSize: '0.75rem',
  fontWeight: 500,
  color: theme.palette.grey[700],
  whiteSpace: 'nowrap',
}));

const InputHelp = styled('div')(({ theme }) => ({
  fontSize: '0.75rem',
  color: theme.palette.grey[600],
}));
