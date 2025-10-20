'use client';

/**
 * 設定ページのクライアントコンポーネント
 * Server Componentから初期データを受け取り、レンダリング
 */

import dynamic from 'next/dynamic';
import { ComponentType } from 'react';

// SettingsLayoutを動的インポート（SSR有効・Client Component境界を明確化）
const SettingsLayout = dynamic<SettingsLayoutProps>(
  () => import('./SettingsLayout'),
  { ssr: true }
);

interface SettingsLayoutProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  initialApiKeyStatus: {
    is_registered: boolean;
    masked_key?: string;
  };
}

const SettingsPageClient = ({
  user,
  initialApiKeyStatus,
}: SettingsLayoutProps) => {
  return (
    <SettingsLayout user={user} initialApiKeyStatus={initialApiKeyStatus} />
  );
};

export default SettingsPageClient;
