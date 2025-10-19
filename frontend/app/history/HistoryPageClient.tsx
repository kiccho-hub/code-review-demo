'use client';

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  styled,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { Session } from 'next-auth';
import { useMemo, useState } from 'react';
import {
  EmptyState,
  HistoryList,
  Pagination,
} from '@/components/features/history';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import type { ChatSessionResponse } from '@/lib/api/sessions';
import { deleteSession } from '@/lib/api/sessions';

interface HistoryPageClientProps {
  session: Session;
  initialSessions: ChatSessionResponse[];
}

// 1ページあたりのセッション数
const ITEMS_PER_PAGE = 10;

const HistoryPageClient = ({
  session,
  initialSessions,
}: HistoryPageClientProps) => {
  // モバイル判定（md未満をモバイルとする）
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [isSidebarOpen, setIsSidebarOpen] = useState(!isMobile);
  const [sessions, setSessions] =
    useState<ChatSessionResponse[]>(initialSessions);

  // フィルタリング用のstate
  const [searchQuery, setSearchQuery] = useState('');
  const [modelFilter, setModelFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState('all');

  // ページネーション用のstate
  const [currentPage, setCurrentPage] = useState(1);

  // 削除ダイアログ用のstate
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

  // サイドバートグル
  const handleToggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // 削除ボタンクリック時（ダイアログを開く）
  const handleDeleteClick = (sessionId: string) => {
    setSessionToDelete(sessionId);
    setDeleteDialogOpen(true);
  };

  // ダイアログキャンセル
  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setSessionToDelete(null);
  };

  // ダイアログ確定（削除実行）
  const handleDeleteConfirm = async () => {
    if (!sessionToDelete) return;

    try {
      await deleteSession(sessionToDelete);
      // 成功したら一覧から削除
      setSessions((prev) => prev.filter((s) => s.id !== sessionToDelete));
      setDeleteDialogOpen(false);
      setSessionToDelete(null);
    } catch (error) {
      console.error('[HISTORY PAGE] Failed to delete session:', error);
      alert('削除に失敗しました。もう一度お試しください。');
    }
  };

  // フィルタリング処理
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      // 検索フィルタ（タイトルで検索）
      if (
        searchQuery &&
        !s.title.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }

      // モデルフィルタ
      if (modelFilter !== 'all') {
        // セッション内のメッセージからモデルを判定（最初のassistantメッセージのmodel_nameを使用）
        // 注: ChatSessionResponseにはmodel情報がないため、titleやlanguageから推測する必要がある
        // ここでは簡易的にtitleに含まれるキーワードで判定
        const titleLower = s.title.toLowerCase();
        if (modelFilter === 'tinyswallow' && !titleLower.includes('tiny')) {
          return false;
        }
        if (modelFilter === 'gpt4o' && !titleLower.includes('gpt')) {
          return false;
        }
      }

      // 言語フィルタ
      if (languageFilter !== 'all') {
        if (s.language?.toLowerCase() !== languageFilter) {
          return false;
        }
      }

      // 期間フィルタ
      if (periodFilter !== 'all') {
        const sessionDate = new Date(s.created_at);
        const now = new Date();

        if (periodFilter === 'today') {
          // 今日
          const todayStart = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
          );
          if (sessionDate < todayStart) {
            return false;
          }
        } else if (periodFilter === 'week') {
          // 今週（過去7日間）
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (sessionDate < weekAgo) {
            return false;
          }
        } else if (periodFilter === 'month') {
          // 今月（過去30日間）
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          if (sessionDate < monthAgo) {
            return false;
          }
        }
      }

      return true;
    });
  }, [sessions, searchQuery, modelFilter, languageFilter, periodFilter]);

  // ページネーション処理
  const totalPages = Math.ceil(filteredSessions.length / ITEMS_PER_PAGE);
  const paginatedSessions = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredSessions.slice(startIndex, endIndex);
  }, [filteredSessions, currentPage]);

  // ページ変更時の処理
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // ページトップにスクロール
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // フィルタ変更時はページを1にリセット
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleModelChange = (value: string) => {
    // ラベルから値に変換
    const modelValue =
      value === 'すべてのモデル'
        ? 'all'
        : value === 'TinySwallow-1.5B'
          ? 'tinyswallow'
          : value === 'GPT-4o'
            ? 'gpt4o'
            : 'all';
    setModelFilter(modelValue);
    setCurrentPage(1);
  };

  const handleLanguageChange = (value: string) => {
    // ラベルから値に変換
    const langValue =
      value === 'すべての言語'
        ? 'all'
        : value === 'JavaScript'
          ? 'javascript'
          : value === 'Python'
            ? 'python'
            : value === 'TypeScript'
              ? 'typescript'
              : value === 'Java'
                ? 'java'
                : value === 'Go'
                  ? 'go'
                  : 'all';
    setLanguageFilter(langValue);
    setCurrentPage(1);
  };

  const handlePeriodChange = (value: string) => {
    // ラベルから値に変換
    const periodValue =
      value === 'すべての期間'
        ? 'all'
        : value === '今日'
          ? 'today'
          : value === '今週'
            ? 'week'
            : value === '今月'
              ? 'month'
              : 'all';
    setPeriodFilter(periodValue);
    setCurrentPage(1);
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
        {/* サイドバー（履歴セクションを非表示 + 検索・フィルター表示） */}
        <Sidebar
          isOpen={isSidebarOpen}
          onToggle={handleToggleSidebar}
          isAuthenticated={true}
          hideHistory={true}
          showSearchFilter={true}
          onSearchChange={handleSearchChange}
          onModelChange={handleModelChange}
          onLanguageChange={handleLanguageChange}
          onPeriodChange={handlePeriodChange}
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
                <>
                  {/* フィルタ後のセッション一覧 */}
                  {filteredSessions.length === 0 ? (
                    <NoResultsMessage>
                      検索条件に一致する履歴が見つかりませんでした
                    </NoResultsMessage>
                  ) : (
                    <>
                      <HistoryList
                        sessions={paginatedSessions}
                        onDelete={handleDeleteClick}
                      />

                      {/* ページネーション（2ページ以上ある場合のみ表示） */}
                      {totalPages > 1 && (
                        <Pagination
                          currentPage={currentPage}
                          totalPages={totalPages}
                          onPageChange={handlePageChange}
                        />
                      )}
                    </>
                  )}
                </>
              )}
            </ContentContainer>
          </ContentArea>
        </MainContent>
      </AppLayout>

      {/* 削除確認ダイアログ */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">レビュー履歴を削除</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            このレビュー履歴を削除してもよろしいですか？
            この操作は取り消すことができません。
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} color="inherit">
            キャンセル
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            variant="contained"
          >
            削除
          </Button>
        </DialogActions>
      </Dialog>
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

const NoResultsMessage = styled('div')(({ theme }) => ({
  padding: theme.spacing(6, 2),
  textAlign: 'center',
  fontSize: '1rem',
  color: theme.palette.text.secondary,
  backgroundColor: 'white',
  borderRadius: '16px',
  boxShadow: theme.shadows[1],
}));
