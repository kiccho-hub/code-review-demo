/**
 * 設定ページ（Server Component）
 * SSRでセッション取得、ユーザーデータ・APIキー状態をフェッチ
 */

import jwt from 'jsonwebtoken';
import dynamic from 'next/dynamic';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { config } from '@/lib/config';
import { ROUTES } from '@/lib/constants';

// Client Componentを動的インポート（index.tsを経由せず直接パス指定）
const SettingsPageClient = dynamic(
  () => import('@/components/features/settings/layout/SettingsPageClient'),
  { ssr: true }
);

/**
 * バックエンドからユーザー情報を取得（SSR）
 * JWT認証を使用
 */
async function getUserData(userId: string) {
  try {
    // NextAuth.jsのセッションをサーバーサイドで取得
    const session = await getServerSession(authOptions);

    if (!session || !session.user || !session.user.email) {
      console.error('[SSR] No authentication session found');
      return null;
    }

    // JWT生成（バックエンドが検証可能な形式）
    const jwtToken = jwt.sign(
      {
        email: session.user.email,
        name: session.user.name,
        image: session.user.image,
        userId: session.user.id,
      },
      config.nextAuth.secret,
      {
        algorithm: 'HS256',
        expiresIn: '15m', // 15分の短命トークン
      }
    );

    const response = await fetch(
      `${config.backendUrl}/api/v1/users/${userId}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        cache: 'no-store', // SSRで常に最新データを取得
      }
    );

    if (!response.ok) {
      console.error(
        `[SSR] Failed to fetch user data: ${response.status} ${response.statusText}`
      );
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error('[SSR] Error fetching user data:', error);
    return null;
  }
}

export default async function SettingsPage() {
  // セッション取得（サーバーサイド）
  const session = await getServerSession(authOptions);

  // 未認証の場合は/loginにリダイレクト
  if (!session || !session.user) {
    redirect(ROUTES.LOGIN);
  }

  // ユーザーデータをSSRで取得
  const userData = await getUserData(session.user.id);

  // APIキー登録状態を判定
  const hasApiKey = userData?.openai_api_key_encrypted
    ? userData.openai_api_key_encrypted.length > 0
    : false;

  // マスク済みキーを生成（存在する場合）
  const maskedKey = hasApiKey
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
