'use client';

import { Box, styled } from '@mui/material';
import type { Session } from 'next-auth';
import { useState } from 'react';
import {
  ApiKeyBanner,
  ChatMessages,
  EmptyState,
  InputArea,
  type Message,
} from '@/components/features/new';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';

// NewPageClientのProps
interface NewPageClientProps {
  session: Session | null;
  hasApiKey: boolean;
}

// NewPageClientコンポーネント
const NewPageClient = ({ session, hasApiKey }: NewPageClientProps) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // 認証状態の判定
  const isAuthenticated = !!session;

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
        />

        {/* メインコンテンツ */}
        <MainContent isSidebarOpen={isSidebarOpen}>
          {/* バナー（認証済みかつAPIキー未登録時のみ表示） */}
          {isAuthenticated && !hasApiKey && <ApiKeyBanner />}

          {/* チャットエリア */}
          <ChatArea data-testid="chat-area">
            {messages.length === 0 ? (
              <EmptyState />
            ) : (
              <ChatMessages
                messages={messages}
                session={session}
                isGenerating={isGenerating}
                onCopy={handleCopy}
                onRegenerate={handleRegenerate}
              />
            )}
          </ChatArea>

          {/* 入力エリア */}
          <InputArea
            onSend={handleSendMessage}
            isGenerating={isGenerating}
            isAuthenticated={isAuthenticated}
            hasApiKey={hasApiKey}
            onStopGenerating={handleStopGenerating}
          />
        </MainContent>
      </AppLayout>
    </PageContainer>
  );
};

export default NewPageClient;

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
  padding: theme.spacing(3),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2.5),
}));
