import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';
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
    redirect(ROUTES.LOGIN);
  }

  // TODO: Phase 12でDB永続化実装後、バックエンドAPIからフェッチに切り替え
  // SSRでセッション一覧を取得（現在はモックデータ）
  const sessions = [
    {
      id: '550e8400-e29b-41d4-a716-446655440001',
      user_id: session.user.id || 'mock-user-id',
      title: 'React Hooksのエラーハンドリング改善',
      language: 'javascript',
      created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30分前
      updated_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440002',
      user_id: session.user.id || 'mock-user-id',
      title: 'Pythonの非同期処理最適化',
      language: 'python',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2時間前
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440003',
      user_id: session.user.id || 'mock-user-id',
      title: 'TypeScript型定義のリファクタリング',
      language: 'typescript',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1日前
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440004',
      user_id: session.user.id || 'mock-user-id',
      title: 'FastAPI認証ミドルウェアのセキュリティ改善',
      language: 'python',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), // 2日前
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440005',
      user_id: session.user.id || 'mock-user-id',
      title: 'Next.js SSRパフォーマンス改善',
      language: 'javascript',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(), // 3日前
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440006',
      user_id: session.user.id || 'mock-user-id',
      title: 'SQLAlchemyクエリの最適化',
      language: 'python',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(), // 5日前
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440007',
      user_id: session.user.id || 'mock-user-id',
      title: 'Material-UIテーマカスタマイズ',
      language: 'typescript',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(), // 1週間前
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    },
  ];

  // Phase 12実装時に以下のコードを使用
  /*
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
  */

  return <HistoryPageClient session={session} initialSessions={sessions} />;
};

export default HistoryPage;
