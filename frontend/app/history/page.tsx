import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';
import HistoryPageClient from './HistoryPageClient';
import { getSessionsServer } from '@/lib/api/server';
import type { ChatSessionResponse } from '@/lib/api/sessions';

/**
 * /history ページ（Server Component）
 * Phase 12: DB永続化対応
 *
 * 認証必須。ユーザーのチャットセッション履歴を表示する。
 * 初期データをSSRでフェッチし、Client Componentに渡す。
 */
const HistoryPage = async () => {
  const session = await getServerSession(authOptions);

  // 認証チェック: 未認証の場合は/loginにリダイレクト
  if (!session?.user) {
    redirect(ROUTES.LOGIN);
  }

  // SSRでセッション一覧を取得（getSessionsServer関数を使用）
  let sessions: ChatSessionResponse[] = [];

  try {
    sessions = await getSessionsServer({ limit: 20, offset: 0 });
  } catch (error) {
    console.error('[HISTORY] Failed to fetch sessions:', error);
  }

  return <HistoryPageClient session={session} initialSessions={sessions} />;
};

export default HistoryPage;
