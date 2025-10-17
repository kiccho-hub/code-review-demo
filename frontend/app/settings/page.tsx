/**
 * 設定ページ（Server Component）
 * SSRでセッション取得、未認証時は/loginにリダイレクト
 */

import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { SettingsLayout } from '@/components/features/SettingsLayout';
import { authOptions } from '@/lib/auth';

export default async function SettingsPage() {
  // セッション取得（サーバーサイド）
  const session = await getServerSession(authOptions);

  // 未認証の場合は/loginにリダイレクト
  if (!session) {
    redirect('/login');
  }

  // APIキー状態はクライアントサイドで取得（プロキシ経由でJWT認証）
  return <SettingsLayout user={session.user} />;
}
