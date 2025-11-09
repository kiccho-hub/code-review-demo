import { notFound, redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import type { Message } from '@/components/features/new';
import CodeReviewClient from '@/components/features/review/CodeReviewClient';
import {
  getSessionsServer,
  getSessionWithMessagesServer,
  getUserServer,
} from '@/lib/api/server';
import { authOptions } from '@/lib/auth';
import {
  BACKEND_MODEL_NAMES,
  BACKEND_TO_FRONTEND_MODEL,
  MODEL_NAMES,
  ROUTES,
  type BackendModelName,
  type ModelName,
} from '@/lib/constants';

/**
 * 過去のレビュー詳細ページ（Server Component）
 * Phase 12: DB永続化対応
 *
 * /history/[id]ルートで過去のチャットセッションを表示します。
 * - 認証必須
 * - セッション取得時にuser_id検証（他人のセッションはアクセス不可）
 * - CodeReviewClientを再利用し、履歴表示モードで動作
 * - SSRでセッション+全メッセージを1回のAPIコールで取得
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

  // セッション+メッセージをSSRで取得
  const reviewSession = await getSessionWithMessagesServer(sessionId);

  if (!reviewSession) {
    // セッションが見つからない場合は404
    notFound();
  }

  // セキュリティ検証: 自分自身のセッションのみアクセス可能
  if (reviewSession.user_id !== session.user.id) {
    // 他人のセッションにアクセスしようとした場合は404
    notFound();
  }

  // バックエンドのMessage型定義
  interface BackendMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    code?: string | null;
    created_at: string;
    model_name?: string | null;
  }

  // DBメッセージをMessage State形式に変換（codeフィールド含む）
  const initialMessages: Message[] = reviewSession.messages.map(
    (msg: BackendMessage) => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      code: msg.code ?? undefined, // ✅ Phase 12: codeフィールド追加（null を undefined に変換）
      timestamp: new Date(msg.created_at).toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      modelName: msg.model_name ?? undefined,
    })
  );

  // エディタ初期値: 最後のuserメッセージからoriginalCodeを抽出
  const allUserMessages = reviewSession.messages.filter(
    (msg: BackendMessage) => msg.role === 'user'
  );
  const latestUserMessage = allUserMessages[allUserMessages.length - 1];
  const initialOriginalCode = latestUserMessage?.code || '';

  // エディタ初期値: 最後のassistantメッセージからimprovedCodeを抽出
  const allAssistantMessages = reviewSession.messages.filter(
    (msg: BackendMessage) => msg.role === 'assistant'
  );
  const latestAssistantMessage =
    allAssistantMessages[allAssistantMessages.length - 1];
  const initialImprovedCode = latestAssistantMessage?.code || '';

  // APIキー登録状態をサーバーサイドで確認
  let hasApiKey = false;
  if (session?.user?.id) {
    const user = await getUserServer(session.user.id);
    // getUserServerはnullを返す可能性がある（エラー時、未ログイン時）
    hasApiKey = !!user?.openai_api_key_encrypted;
  }

  // 最新のモデルを取得（セッションに保存されている）
  // バックエンドの値: 'tinyswallow' | 'gpt-4o' | null
  const sessionModel = reviewSession.model as BackendModelName | null;
  let initialSelectedModel: ModelName = MODEL_NAMES.TINYSWALLOW; // デフォルト

  // バックエンドのモデル名をフロントエンドのModelName型に変換
  if (sessionModel) {
    // マッピングを使用して安全に変換
    const mappedModel = BACKEND_TO_FRONTEND_MODEL[sessionModel];
    if (mappedModel) {
      // APIキー未登録の場合、GPT-4oは選択できないためTinySwallowを強制
      if (mappedModel === MODEL_NAMES.GPT4O && !hasApiKey) {
        initialSelectedModel = MODEL_NAMES.TINYSWALLOW;
      } else {
        initialSelectedModel = mappedModel;
      }
    }
  }
  // null or 不明な値の場合はデフォルト（TinySwallow）を使用

  // サイドバー用の履歴データを取得（認証済みの場合のみ、最新10件）
  const recentSessions = session?.user?.id
    ? await getSessionsServer({ limit: 10 })
    : [];

  // CodeReviewClientに履歴データを渡す
  // sessionIdはCodeReviewClient内でuseRouter()から取得するため、propsとして渡さない
  return (
    <CodeReviewClient
      session={session}
      hasApiKey={hasApiKey}
      initialMessages={initialMessages}
      initialOriginalCode={initialOriginalCode}
      initialImprovedCode={initialImprovedCode}
      initialSelectedModel={initialSelectedModel}
      recentSessions={recentSessions}
    />
  );
};

export default HistoryDetailPage;
