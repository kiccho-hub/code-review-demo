'use client';

import { Box, styled } from '@mui/material';
import { useState } from 'react';
import type { Session } from 'next-auth';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import { EmptyState, HistoryList } from '@/components/features/history';
import type { ChatSessionResponse } from '@/lib/api/sessions';
import { deleteSession } from '@/lib/api/sessions';

interface HistoryPageClientProps {
  session: Session;
  initialSessions: ChatSessionResponse[];
}

const HistoryPageClient = ({
  session,
  initialSessions,
}: HistoryPageClientProps) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sessions, setSessions] =
    useState<ChatSessionResponse[]>(initialSessions);

  // サイドバートグル
  const handleToggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // セッション削除処理
  const handleDeleteSession = async (sessionId: string) => {
    try {
      await deleteSession(sessionId);
      // 成功したら一覧から削除
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (error) {
      console.error('[HISTORY PAGE] Failed to delete session:', error);
      alert('削除に失敗しました。もう一度お試しください。');
    }
  };

  return (
    <PageContainer data-testid="history-page">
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
          isAuthenticated={true}
        />

        {/* メインコンテンツ */}
        <MainContent isSidebarOpen={isSidebarOpen}>
          <ContentArea>
            <ContentContainer>
              {/* ページヘッダー */}
              <PageHeader>
                <PageTitle>レビュー履歴</PageTitle>
                <PageDescription>
                  過去に実行したコードレビューを検索・確認できます
                </PageDescription>
              </PageHeader>

              {/* セッション一覧または空状態 */}
              {sessions.length === 0 ? (
                <EmptyState />
              ) : (
                <HistoryList
                  sessions={sessions}
                  onDelete={handleDeleteSession}
                />
              )}
            </ContentContainer>
          </ContentArea>
        </MainContent>
      </AppLayout>
    </PageContainer>
  );
};

export default HistoryPageClient;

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

const ContentArea = styled(Box)(({ theme }) => ({
  flex: 1,
  overflowY: 'auto',
  padding: theme.spacing(4, 3),

  [theme.breakpoints.down('md')]: {
    padding: theme.spacing(3, 2),
  },

  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2),
  },
}));

const ContentContainer = styled(Box)({
  maxWidth: '900px',
  margin: '0 auto',
});

const PageHeader = styled('div')(({ theme }) => ({
  marginBottom: theme.spacing(4),
}));

const PageTitle = styled('h1')(({ theme }) => ({
  fontSize: '2.25rem', // font-size-4xl
  fontWeight: 700,
  color: theme.palette.text.primary,
  marginBottom: theme.spacing(1.5),

  [theme.breakpoints.down('sm')]: {
    fontSize: '1.875rem', // font-size-3xl
  },
}));

const PageDescription = styled('p')(({ theme }) => ({
  fontSize: '1rem',
  color: theme.palette.text.secondary,
  lineHeight: 1.6,
}));
