'use client';

import { Box, styled } from '@mui/material';
import { useState } from 'react';
import { useSession } from 'next-auth/react';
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

// NewPageコンポーネント
const NewPage = () => {
  const { data: session, status } = useSession();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // 認証状態とAPIキー状態の判定
  const isAuthenticated = status === 'authenticated';
  const hasApiKey = false; // モック: 常にfalseでGPT-4oを無効化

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
      {/* ヘッダー */}
      <Header data-testid="header">
        <HeaderLeft>
          {/* サイドバートグルボタン */}
          <SidebarToggleButton
            onClick={handleToggleSidebar}
            data-testid="sidebar-toggle"
            title={isSidebarOpen ? 'サイドバーを閉じる' : 'サイドバーを開く'}
          >
            <RectangleWithChevronIcon />
          </SidebarToggleButton>

          {/* ロゴ */}
          <Logo href="/" data-testid="logo">
            <CameraIcon />
            <span>AI Code Reviewer</span>
          </Logo>
        </HeaderLeft>

        <HeaderRight>
          {/* ユーザーメニュー */}
          {isAuthenticated ? (
            <UserMenu data-testid="user-menu">
              <UserAvatar>
                {session?.user?.name?.substring(0, 2).toUpperCase() || 'YK'}
              </UserAvatar>
              <span>{session?.user?.name || 'ゲスト'}</span>
            </UserMenu>
          ) : (
            <LoginLink href="/login">ログイン</LoginLink>
          )}
        </HeaderRight>
      </Header>

      {/* メインレイアウト */}
      <AppLayout>
        {/* サイドバー */}
        <Sidebar isOpen={isSidebarOpen} onToggle={handleToggleSidebar} />

        {/* メインコンテンツ */}
        <MainContent>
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
                as="a"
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
                  コードと質問を入力すると、AIがレビューやアドバイスを提供します。
                  <br />
                  何度でも質問を続けて、理解を深めることができます。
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
              {/* 設定行（モデル選択など） */}
              <InputSettingsRow>
                <SettingGroup>
                  <SettingLabel>モデル:</SettingLabel>
                  <ModelSelector />
                </SettingGroup>
              </InputSettingsRow>

              {/* 入力フィールド */}
              <CodeInput
                onSend={handleSendMessage}
                isGenerating={isGenerating}
                isAuthenticated={isAuthenticated}
              />

              {/* ヘルプテキスト */}
              <InputHelp>
                💡 コードと質問を入力して、継続的に対話できます
              </InputHelp>
            </InputContainer>
          </InputArea>
        </MainContent>
      </AppLayout>
    </PageContainer>
  );
};

export default NewPage;

// アイコンSVGコンポーネント

const RectangleWithChevronIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M9 3v18" />
  </svg>
);

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
  </svg>
);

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

const Header = styled(Box)(({ theme }) => ({
  height: '64px',
  backgroundColor: theme.palette.primary.dark,
  color: 'white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: theme.spacing(0, 3),
  boxShadow: theme.shadows[4],
  zIndex: theme.zIndex.appBar,
}));

const HeaderLeft = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
}));

const SidebarToggleButton = styled('button')(({ theme }) => ({
  width: '40px',
  height: '40px',
  background: 'transparent',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  cursor: 'pointer',
  color: 'white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'background-color 0.2s ease',

  '&:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },

  '& svg': {
    width: '24px',
    height: '24px',
  },
}));

const Logo = styled('a')(({ theme }) => ({
  fontSize: '1.25rem',
  fontWeight: 700,
  color: theme.palette.primary.light,
  textDecoration: 'none',
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),

  '& svg': {
    width: '32px',
    height: '32px',
  },
}));

const HeaderRight = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
}));

const UserMenu = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  cursor: 'pointer',
  padding: theme.spacing(1, 1.5),
  borderRadius: '16px',
  transition: 'background-color 0.2s ease',

  '&:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
}));

const UserAvatar = styled(Box)(({ theme }) => ({
  width: '32px',
  height: '32px',
  borderRadius: '50%',
  backgroundColor: theme.palette.primary.main,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 600,
  fontSize: '0.875rem',
}));

const LoginLink = styled('a')(({ theme }) => ({
  color: 'white',
  textDecoration: 'none',
  padding: theme.spacing(1, 2),
  borderRadius: theme.shape.borderRadius,
  border: '1px solid white',
  transition: 'all 0.2s ease',

  '&:hover': {
    backgroundColor: 'white',
    color: theme.palette.primary.dark,
  },
}));

const AppLayout = styled(Box)({
  display: 'flex',
  flex: 1,
  overflow: 'hidden',
});

const MainContent = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  backgroundColor: theme.palette.grey[50],
  transition: 'margin-left 0.3s ease',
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

const BannerContent = styled(Box)(({ theme }) => ({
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

const BannerButton = styled('button')(({ theme }) => ({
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

const UserMessageContent = styled(Box)({
  flex: 1,
});

const UserMessageBubble = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2, 2.5),
  borderRadius: '16px',
  fontSize: '1rem',
  lineHeight: 1.6,
  backgroundColor: theme.palette.primary.main,
  color: 'white',
  borderBottomRightRadius: '8px',

  '& pre': {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    color: 'white',
    padding: theme.spacing(1.5),
    borderRadius: '8px',
    overflow: 'auto',
    margin: theme.spacing(1.5, 0),
    fontFamily: 'monospace',
    fontSize: '14px',
    lineHeight: 1.6,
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
  padding: theme.spacing(2, 3),
}));

const InputContainer = styled(Box)({
  maxWidth: '900px',
  margin: '0 auto',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
});

const InputSettingsRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
  padding: theme.spacing(1, 0),
}));

const SettingGroup = styled(Box)(({ theme }) => ({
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
  textAlign: 'center',
}));
