import { getServerSession } from 'next-auth';
// モックアップ準拠の新実装を使用
import CodeReviewClientNew from '@/components/features/review/CodeReviewClientNew';
import { getUser } from '@/lib/api/users';
import { authOptions } from '@/lib/auth';

// Server Component
const NewPage = async () => {
  // サーバーサイドでセッションを取得
  const session = await getServerSession(authOptions);

  // APIキー登録状態をサーバーサイドで確認
  let hasApiKey = false;
  if (session?.user?.id) {
    try {
      const user = await getUser(session.user.id);
      hasApiKey = !!user.openai_api_key_encrypted;
    } catch (error) {
      console.error('[NEW PAGE] Failed to fetch user data:', error);
      // エラー時はfalseのまま（APIキー未登録として扱う）
    }
  }

  return <CodeReviewClientNew session={session} hasApiKey={hasApiKey} />;
};

export default NewPage;
