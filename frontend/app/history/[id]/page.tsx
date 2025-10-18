import { getServerSession } from 'next-auth';
import { notFound, redirect } from 'next/navigation';
import { Alert } from '@mui/material';
import { authOptions } from '@/lib/auth';
import { getSessionWithMessagesServer } from '@/lib/api/server';
import { getUser } from '@/lib/api/users';
import CodeReviewClient from '@/components/features/review/CodeReviewClient';
import type { Message } from '@/components/features/new';

// ============================================================
// モックデータ（UIデバッグ用）
// ⚠️ Phase 12でデータ永続化が完了したら、このセクション全体を削除してOK
// ============================================================
const MOCK_SESSIONS = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    user_id: 'mock-user-id',
    title: 'React Hooksのエラーハンドリング改善',
    language: 'javascript',
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    messages: [
      {
        id: 'msg-1',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440001',
        role: 'user' as const,
        content: `const MyComponent = () => {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch('/api/data')
      .then(res => res.json())
      .then(data => setData(data));
  }, []);

  return <div>{data?.name}</div>;
};`,
        created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      },
      {
        id: 'msg-2',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440001',
        role: 'assistant' as const,
        content: `# コードレビュー結果

## 良い点
- React Hooksの基本的な使い方は理解できています
- useEffectでデータフェッチを行っている

## 改善点

### 1. エラーハンドリングが不足
fetchでエラーが発生した場合の処理がありません。

**改善案**:
\`\`\`javascript
const [data, setData] = useState(null);
const [error, setError] = useState(null);
const [loading, setLoading] = useState(true);

useEffect(() => {
  fetch('/api/data')
    .then(res => {
      if (!res.ok) throw new Error('Fetch failed');
      return res.json();
    })
    .then(data => {
      setData(data);
      setError(null);
    })
    .catch(err => setError(err.message))
    .finally(() => setLoading(false));
}, []);
\`\`\`

### 2. Optional Chainingは良いが、nullチェックも追加
\`data?.name\`は良いですが、dataがnullの場合の表示も考慮しましょう。

**改善案**:
\`\`\`javascript
return (
  <div>
    {loading && <p>Loading...</p>}
    {error && <p>Error: {error}</p>}
    {data && <p>{data.name}</p>}
  </div>
);
\`\`\``,
        model_name: 'tinyswallow',
        tokens_used: 150,
        created_at: new Date(Date.now() - 1000 * 60 * 29).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 29).toISOString(),
      },
    ],
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    user_id: 'mock-user-id',
    title: 'TypeScript型定義の最適化',
    language: 'typescript',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    messages: [
      {
        id: 'msg-3',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440002',
        role: 'user' as const,
        content: `interface User {
  name: string;
  age: number;
  email: string;
}

function getUser(id: string): User {
  return { name: 'John', age: 30, email: 'john@example.com' };
}`,
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      },
      {
        id: 'msg-4',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440002',
        role: 'assistant' as const,
        content: `# TypeScript型定義レビュー

## 良い点
- インターフェースで型定義されている
- 関数の戻り値の型が明示されている

## 改善提案

### 1. 非同期処理を考慮
APIから取得する場合は非同期にすべきです。

\`\`\`typescript
async function getUser(id: string): Promise<User> {
  const response = await fetch(\`/api/users/\${id}\`);
  return response.json();
}
\`\`\`

### 2. エラーハンドリング型を追加
\`\`\`typescript
type Result<T> =
  | { success: true; data: T }
  | { success: false; error: string };

async function getUser(id: string): Promise<Result<User>> {
  try {
    const response = await fetch(\`/api/users/\${id}\`);
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
\`\`\``,
        model_name: 'gpt-4o',
        tokens_used: 200,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 2 + 5000
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 2 + 5000
        ).toISOString(),
      },
    ],
  },
];
// ============================================================
// モックデータセクション終了
// ============================================================

/**
 * 過去のレビュー詳細ページ（Server Component）
 *
 * /history/[id]ルートで過去のチャットセッションを表示します。
 * - 認証必須
 * - セッション取得時にuser_id検証（他人のセッションはアクセス不可）
 * - CodeReviewClientを再利用し、履歴表示モードで動作
 *
 * ⚠️ フォールバック戦略:
 * - 優先順位1: 実際のバックエンドAPI（本来の実装）
 * - 優先順位2: モックデータ（APIエラー時のフォールバック）
 * - Phase 12でモックデータセクション削除 → 本来の実装のみ残る
 */
const HistoryDetailPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  // 認証チェック
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    // 未認証の場合は/loginにリダイレクト
    redirect('/login');
  }

  // URLパラメータからセッションIDを取得
  const { id: sessionId } = await params;

  let reviewSession: any;
  let useMockData = false;

  // ============================================================
  // フォールバック戦略: 実際のAPI → モックデータ
  // ============================================================
  try {
    // まず実際のAPIを試みる（本来の実装）
    reviewSession = await getSessionWithMessagesServer(sessionId);

    if (!reviewSession) {
      // セッションが見つからない場合は404
      notFound();
    }

    // セキュリティ検証: 自分自身のセッションのみアクセス可能
    // ✅ 正しい実装: user_id（UUID）で検証
    if (reviewSession.user_id !== session.user.id) {
      // 他人のセッションにアクセスしようとした場合は404
      notFound();
    }
  } catch (error) {
    // APIエラー時はモックデータにフォールバック（UIデバッグ用）
    console.log(
      '[MOCK MODE] API call failed, using mock data for UI verification',
      error
    );
    useMockData = true;

    const mockSession = MOCK_SESSIONS.find((s) => s.id === sessionId);

    if (!mockSession) {
      // モックデータにも存在しない場合は404
      notFound();
    }

    reviewSession = mockSession;
  }

  // メッセージをCodeReviewClient用の形式に変換
  const initialMessages: Message[] = reviewSession.messages.map((msg: any) => ({
    id: msg.id,
    role: msg.role,
    content: msg.content,
    timestamp: new Date(msg.created_at).toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    modelName: msg.model_name || undefined,
  }));

  // APIキー登録状態をサーバーサイドで確認（/newページと同じロジック）
  let hasApiKey = false;
  if (session?.user?.id) {
    try {
      const user = await getUser(session.user.id);
      hasApiKey = !!user.openai_api_key_encrypted;
    } catch (error) {
      console.error('[HISTORY DETAIL] Failed to fetch user data:', error);
      // エラー時はfalseのまま（APIキー未登録として扱う）
    }
  }

  return (
    <>
      {/* モックモード時の通知バナー（Phase 12で削除） */}
      {useMockData && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          【デバッグモード】モックデータを表示しています。Phase
          12でデータ永続化が完了すると、実際のデータが表示されます。
        </Alert>
      )}

      {/* CodeReviewClientを再利用（初期値を渡す） */}
      <CodeReviewClient
        session={session}
        hasApiKey={hasApiKey}
        initialMessages={initialMessages}
        sessionId={sessionId}
      />
    </>
  );
};

export default HistoryDetailPage;
