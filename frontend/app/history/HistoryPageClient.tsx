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
import { debounce } from 'lodash';
import type { Session } from 'next-auth';
import { useEffect, useId, useRef, useState } from 'react';
import {
  EmptyState,
  HistoryList,
  Pagination,
  SearchFilterBar,
} from '@/components/features/history';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import { useNetworkState } from '@/hooks/useNetworkState';
import { useToast } from '@/hooks/useToast';
import type { ChatSessionResponse } from '@/lib/api/sessions';
import { deleteSession, getSessions } from '@/lib/api/sessions';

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

  // Toast表示用のフック
  const { showToast } = useToast();

  // Phase 13: ネットワーク状態監視
  const isOnline = useNetworkState();
  const prevIsOnlineRef = useRef<boolean>(isOnline);

  // Dialog用のユニークID生成
  const dialogTitleId = useId();
  const dialogDescId = useId();

  const [isSidebarOpen, setIsSidebarOpen] = useState(!isMobile);
  const [sessions, setSessions] =
    useState<ChatSessionResponse[]>(initialSessions);

  // Phase 12: APIベースフィルタリング用のstate
  const [searchQuery, setSearchQuery] = useState(''); // 表示用state（UI即座反映）
  const [modelFilter, setModelFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [_isLoading, setIsLoading] = useState(false);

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
  // Phase 14: 楽観的UI更新 + ロールバック実装
  const handleDeleteConfirm = async () => {
    if (!sessionToDelete) return;

    // ダイアログを閉じる
    setDeleteDialogOpen(false);

    // 1. 楽観的UI更新: 即座にUIから削除（ユーザー体験向上）
    const sessionToDeleteBackup = sessions.find(
      (s) => s.id === sessionToDelete
    );
    setSessions((prev) => prev.filter((s) => s.id !== sessionToDelete));

    try {
      // 2. バックグラウンドでAPI呼び出し
      await deleteSession(sessionToDelete);

      // 3. 成功Toast表示
      showToast('レビュー履歴を削除しました', 'success');
      setSessionToDelete(null);
    } catch (error) {
      console.error('[HISTORY PAGE] Failed to delete session:', error);

      // 4. 失敗時のロールバック: 削除した項目を復元
      if (sessionToDeleteBackup) {
        setSessions((prev) => {
          // 元の位置に挿入するため、created_atでソートして復元
          const restored = [...prev, sessionToDeleteBackup].sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          );
          return restored;
        });
      }

      // 5. エラーToast表示
      const errorMessage =
        error instanceof Error ? error.message : '削除に失敗しました';
      showToast(errorMessage, 'error');
    }
  };

  // デバウンス関数をuseRefで安定化（再生成されない）
  const debouncedFetchSessionsRef = useRef(
    debounce(async (search: string, lang: string, model: string) => {
      setIsLoading(true);
      try {
        const result = await getSessions({
          language: lang !== 'all' ? lang : undefined,
          model: model !== 'all' ? model : undefined,
          search: search || undefined,
          limit: 20,
          offset: 0,
        });
        setSessions(result);
      } catch (error) {
        console.error('[HISTORY] Failed to fetch filtered sessions:', error);
      } finally {
        setIsLoading(false);
      }
    }, 500)
  );

  // フィルター・検索変更時にデバウンス付きで検索実行
  useEffect(() => {
    debouncedFetchSessionsRef.current(searchQuery, languageFilter, modelFilter);

    // クリーンアップ: コンポーネントアンマウント時にデバウンスをキャンセル
    return () => {
      debouncedFetchSessionsRef.current.cancel();
    };
  }, [searchQuery, languageFilter, modelFilter]);

  // フィルター変更時はページを1にリセット
  useEffect(() => {
    setCurrentPage(1);
  }, []);

  // ページネーション処理（クライアントサイド）
  const totalPages = Math.ceil(sessions.length / ITEMS_PER_PAGE);
  const paginatedSessions = sessions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // ページ変更時の処理
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // ページトップにスクロール
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Phase 13: オンライン/オフライン状態変化Toast
  useEffect(() => {
    // isOnlineがfalse→trueに変化した時（オンライン復帰）
    if (prevIsOnlineRef.current === false && isOnline === true) {
      showToast('オンラインに戻りました', 'success');
    }
    // isOnlineがtrue→falseに変化した時（オフライン遷移）
    else if (prevIsOnlineRef.current === true && isOnline === false) {
      showToast(
        'オフラインになりました。削除や検索機能は使用できません。',
        'warning'
      );
    }

    // 前回の値を更新
    prevIsOnlineRef.current = isOnline;
  }, [isOnline, showToast]);

  // フィルター変更ハンドラー
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
  };

  const handleModelChange = (value: string) => {
    setModelFilter(value);
  };

  const handleLanguageChange = (value: string) => {
    setLanguageFilter(value);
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
          <ContentArea data-scrollable="true">
            <ContentContainer>
              {/* ページヘッダー */}
              <PageHeader>
                <PageTitle>レビュー履歴</PageTitle>
                <PageDescription>
                  過去に実行したコードレビューを検索・確認できます
                </PageDescription>
              </PageHeader>

              {/* 検索・フィルターバー（Phase 13: オフライン時は無効化） */}
              <SearchFilterBar
                searchQuery={searchQuery}
                onSearchChange={handleSearchChange}
                modelFilter={modelFilter}
                onModelChange={handleModelChange}
                languageFilter={languageFilter}
                onLanguageChange={handleLanguageChange}
                disabled={!isOnline}
              />

              {/* セッション一覧または空状態 */}
              {sessions.length === 0 ? (
                <EmptyState
                  variant={
                    searchQuery ||
                    modelFilter !== 'all' ||
                    languageFilter !== 'all'
                      ? 'no-results'
                      : 'no-sessions'
                  }
                />
              ) : (
                <>
                  <HistoryList
                    sessions={paginatedSessions}
                    onDelete={handleDeleteClick}
                    isOnline={isOnline}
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
            </ContentContainer>
          </ContentArea>
        </MainContent>
      </AppLayout>

      {/* 削除確認ダイアログ */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        aria-labelledby={dialogTitleId}
        aria-describedby={dialogDescId}
      >
        <DialogTitle id={dialogTitleId}>レビュー履歴を削除</DialogTitle>
        <DialogContent>
          <DialogContentText id={dialogDescId}>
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
  marginLeft: isSidebarOpen ? '280px' : 0, // サイドバー開閉に応じてマージン調整

  // モバイル: サイドバーをオーバーレイ表示するため、マージン不要
  [theme.breakpoints.down('md')]: {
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
