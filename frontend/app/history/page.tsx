import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import HistoryPageClient from './HistoryPageClient';

/**
 * /history ページ（Server Component）
 *
 * 認証必須。ユーザーのチャットセッション履歴を表示する。
 * 初期データをSSRでフェッチし、Client Componentに渡す。
 */
const HistoryPage = async () => {
  const session = await getServerSession(authOptions);

  // 認証チェック: 未認証の場合は/loginにリダイレクト
  if (!session?.user) {
    redirect('/login');
  }

  // SSRでセッション一覧を取得
  let sessions = [];
  try {
    const backendUrl =
      process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
    const response = await fetch(
      `${backendUrl}/api/v1/sessions?user_id=${session.user.id}&limit=20&offset=0`,
      {
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.ok) {
      sessions = await response.json();
    } else {
      console.error(
        '[HISTORY PAGE] Failed to fetch sessions:',
        response.status
      );
    }
  } catch (error) {
    console.error('[HISTORY PAGE] Failed to fetch sessions:', error);
  }

  return <HistoryPageClient session={session} initialSessions={sessions} />;
};

export default HistoryPage;
