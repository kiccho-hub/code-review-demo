'use client';

/**
 * 設定ページのクライアントコンポーネント
 * Server Componentから初期データを受け取り、レンダリング
 */

import SettingsLayout from './SettingsLayout';

interface SettingsLayoutProps {
  user: {
    id?: string; // UUID - アカウント削除に必要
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
