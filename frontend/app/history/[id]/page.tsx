import { getServerSession } from 'next-auth';
import { notFound, redirect } from 'next/navigation';
import { Alert } from '@mui/material';
import { authOptions } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';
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
        id: 'msg-1-1',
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
        id: 'msg-1-2',
        chat_session_id: '1',
        role: 'assistant' as const,
        content: `# コードレビュー結果

## 良い点
- React Hooksの基本的な使い方は理解できています
- useEffectでデータフェッチを行っている

## 改善点

### 1. エラーハンドリングが不足
fetchでエラーが発生した場合の処理がありません。`,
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
        id: 'msg-2-1',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440002',
        role: 'user' as const,
        content: `interface User {
  name: string;
  age: number;
  email: string;
}`,
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      },
      {
        id: 'msg-2-2',
        chat_session_id: '2',
        role: 'assistant' as const,
        content: `# TypeScript型定義レビュー

## 良い点
- インターフェースで型定義されている`,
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
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    user_id: 'mock-user-id',
    title: 'APIエンドポイントのリファクタリング',
    language: 'python',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    messages: [
      {
        id: 'msg-3-1',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440003',
        role: 'user' as const,
        content: `@app.get("/users/{id}")
def get_user(id: int):
    return db.query(User).filter(User.id == id).first()`,
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      },
      {
        id: 'msg-3-2',
        chat_session_id: '3',
        role: 'assistant' as const,
        content: `# FastAPI エンドポイントレビュー

## 改善提案
- 非同期処理を使用してパフォーマンス改善
- エラーハンドリングの追加`,
        model_name: 'tinyswallow',
        tokens_used: 120,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 5 + 3000
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 5 + 3000
        ).toISOString(),
      },
    ],
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440004',
    user_id: 'mock-user-id',
    title: 'Zodスキーマのバリデーション強化',
    language: 'typescript',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    messages: [
      {
        id: 'msg-4-1',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440004',
        role: 'user' as const,
        content: `const userSchema = z.object({
  email: z.string(),
  age: z.number()
});`,
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      },
      {
        id: 'msg-4-2',
        chat_session_id: '4',
        role: 'assistant' as const,
        content: `# Zod スキーマレビュー

## 改善提案
- emailバリデーションの追加
- ageの範囲チェック`,
        model_name: 'gpt-4o',
        tokens_used: 180,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 + 4000
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 + 4000
        ).toISOString(),
      },
    ],
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440005',
    user_id: 'mock-user-id',
    title: 'Next.js App Routerのキャッシュ戦略',
    language: 'typescript',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    messages: [
      {
        id: 'msg-5-1',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440005',
        role: 'user' as const,
        content: `export const revalidate = 3600;`,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 2
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 2
        ).toISOString(),
      },
      {
        id: 'msg-5-2',
        chat_session_id: '5',
        role: 'assistant' as const,
        content: `# Next.js キャッシュ戦略レビュー

## 良い点
- 適切なrevalidate設定`,
        model_name: 'tinyswallow',
        tokens_used: 90,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 2 + 2000
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 2 + 2000
        ).toISOString(),
      },
    ],
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440006',
    user_id: 'mock-user-id',
    title: 'FastAPI依存性注入パターン改善',
    language: 'python',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    messages: [
      {
        id: 'msg-6-1',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440006',
        role: 'user' as const,
        content: `def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()`,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 3
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 3
        ).toISOString(),
      },
      {
        id: 'msg-6-2',
        chat_session_id: '6',
        role: 'assistant' as const,
        content: `# FastAPI 依存性注入レビュー

## 良い点
- 正しいジェネレーターパターン`,
        model_name: 'gpt-4o',
        tokens_used: 140,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 3 + 3000
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 3 + 3000
        ).toISOString(),
      },
    ],
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440007',
    user_id: 'mock-user-id',
    title: 'SQLAlchemy N+1問題の解消',
    language: 'python',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    messages: [
      {
        id: 'msg-7-1',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440007',
        role: 'user' as const,
        content: `users = session.query(User).all()
for user in users:
    print(user.posts)`,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 5
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 5
        ).toISOString(),
      },
      {
        id: 'msg-7-2',
        chat_session_id: '7',
        role: 'assistant' as const,
        content: `# SQLAlchemy N+1問題レビュー

## 問題点
- N+1クエリ問題が発生しています

## 改善案
- joinedloadを使用`,
        model_name: 'tinyswallow',
        tokens_used: 160,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 5 + 4000
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 5 + 4000
        ).toISOString(),
      },
    ],
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440008',
    user_id: 'mock-user-id',
    title: 'Material-UI Themeカスタマイズ',
    language: 'typescript',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    messages: [
      {
        id: 'msg-8-1',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440008',
        role: 'user' as const,
        content: `const theme = createTheme({
  palette: {
    primary: { main: '#1976d2' }
  }
});`,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 7
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 7
        ).toISOString(),
      },
      {
        id: 'msg-8-2',
        chat_session_id: '8',
        role: 'assistant' as const,
        content: `# Material-UI Themeレビュー

## 良い点
- 基本的なTheme設定`,
        model_name: 'gpt-4o',
        tokens_used: 100,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 7 + 2000
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 7 + 2000
        ).toISOString(),
      },
    ],
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440009',
    user_id: 'mock-user-id',
    title: 'JWTトークンのリフレッシュロジック',
    language: 'typescript',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
    messages: [
      {
        id: 'msg-9-1',
        chat_session_id: '550e8400-e29b-41d4-a716-446655440009',
        role: 'user' as const,
        content: `const refreshToken = async (token: string) => {
  return await fetch('/api/refresh', {
    headers: { Authorization: token }
  });
};`,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 10
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 10
        ).toISOString(),
      },
      {
        id: 'msg-9-2',
        chat_session_id: '9',
        role: 'assistant' as const,
        content: `# JWTリフレッシュロジックレビュー

## 改善提案
- エラーハンドリング追加`,
        model_name: 'tinyswallow',
        tokens_used: 130,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 10 + 3000
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 10 + 3000
        ).toISOString(),
      },
    ],
  },
  {
    id: '550e8400-e29b-41d4-a716-44665544000a',
    user_id: 'mock-user-id',
    title: 'Playwright E2Eテストの安定化',
    language: 'typescript',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
    messages: [
      {
        id: 'msg-10-1',
        chat_session_id: '550e8400-e29b-41d4-a716-44665544000a',
        role: 'user' as const,
        content: `test('login flow', async ({ page }) => {
  await page.goto('/login');
  await page.click('button');
});`,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 14
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 14
        ).toISOString(),
      },
      {
        id: 'msg-10-2',
        chat_session_id: '10',
        role: 'assistant' as const,
        content: `# Playwright テストレビュー

## 改善提案
- より具体的なセレクター使用`,
        model_name: 'gpt-4o',
        tokens_used: 110,
        created_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 14 + 2000
        ).toISOString(),
        updated_at: new Date(
          Date.now() - 1000 * 60 * 60 * 24 * 14 + 2000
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
    redirect(ROUTES.LOGIN);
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

  // CodeReviewClientを再利用（初期値を渡す）
  return (
    <CodeReviewClient
      session={session}
      hasApiKey={hasApiKey}
      initialMessages={initialMessages}
      sessionId={sessionId}
    />
  );
};

export default HistoryDetailPage;
