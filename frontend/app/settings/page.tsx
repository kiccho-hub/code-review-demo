/**
 * 設定ページ（Server Component）
 * SSRでセッション取得、APIキー状態取得、未認証時は/loginにリダイレクト
 */

import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { SettingsLayout } from '@/components/features/SettingsLayout';
import { getApiKeyStatusServer } from '@/lib/api/server';
import { authOptions } from '@/lib/auth';

export default async function SettingsPage() {
  // セッション取得（サーバーサイド）
  const session = await getServerSession(authOptions);

  // 未認証の場合は/loginにリダイレクト
  if (!session) {
    redirect('/login');
  }

  // APIキー状態取得（サーバーサイド）
  const apiKeyStatus = await getApiKeyStatusServer();

  return (
    <SettingsLayout
      user={session.user}
      apiKeyStatus={{
        is_registered: apiKeyStatus?.is_registered ?? false,
        masked_key: apiKeyStatus?.masked_key,
      }}
    />
  );
}
