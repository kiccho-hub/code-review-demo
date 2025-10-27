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
    } catch (error: any) {
      // バックエンドが起動していない場合は情報ログのみ（オフライン対応）
      if (error.code === 'ECONNREFUSED') {
        console.info(
          '[NEW PAGE] Backend server is not running. Operating in offline mode (TinySwallow only).'
        );
      } else {
        // その他のエラーは警告として記録
        console.warn('[NEW PAGE] Failed to fetch user data:', error.message);
      }
      // エラー時はfalseのまま（APIキー未登録として扱う）
    }
  }

  return <CodeReviewClientNew session={session} hasApiKey={hasApiKey} />;
};

export default NewPage;
