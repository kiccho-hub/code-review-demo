import { getServerSession } from 'next-auth';
// モックアップ準拠の新実装を使用
import CodeReviewClient from '@/components/features/review/CodeReviewClient';
import { getUserServer, getSessionsServer } from '@/lib/api/server';
import { authOptions } from '@/lib/auth';

// Server Component
const NewPage = async () => {
  // サーバーサイドでセッションを取得
  const session = await getServerSession(authOptions);

  // APIキー登録状態をサーバーサイドで確認
  let hasApiKey = false;
  if (session?.user?.id) {
    const user = await getUserServer(session.user.id);
    // getUserServerはnullを返す可能性がある（エラー時、未ログイン時）
    hasApiKey = !!user?.openai_api_key_encrypted;
  }

  // サイドバー用の履歴データを取得（認証済みの場合のみ、最新10件）
  const recentSessions = session?.user?.id
    ? await getSessionsServer({ limit: 10 })
    : [];

  return (
    <CodeReviewClient
      session={session}
      hasApiKey={hasApiKey}
      recentSessions={recentSessions}
    />
  );
};

export default NewPage;
