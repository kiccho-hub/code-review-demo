/**
 * 設定ページ（Server Component）
 * SSRでセッション取得、ユーザーデータ・APIキー状態をフェッチ
 */

import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import SettingsPageClient from '@/components/features/settings/layout/SettingsPageClient';
import { getUserServer } from '@/lib/api/server';
import { authOptions } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';

export default async function SettingsPage() {
  // セッション取得（サーバーサイド）
  const session = await getServerSession(authOptions);

  // 未認証の場合は/loginにリダイレクト
  if (!session || !session.user) {
    redirect(ROUTES.LOGIN);
  }

  // ユーザーデータをSSRで取得
  const userData = await getUserServer(session.user.id);

  // APIキー登録状態を判定
  const hasApiKey = userData?.openai_api_key_encrypted
    ? userData.openai_api_key_encrypted.length > 0
    : false;

  // マスク済みキーを生成（存在する場合）
  const maskedKey =
    hasApiKey && userData?.openai_api_key_encrypted
      ? `sk-...${userData.openai_api_key_encrypted.slice(-4)}`
      : undefined;

  return (
    <SettingsPageClient
      user={session.user}
      initialApiKeyStatus={{
        is_registered: hasApiKey,
        masked_key: maskedKey,
      }}
    />
  );
}
