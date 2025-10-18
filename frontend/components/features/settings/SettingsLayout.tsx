'use client';

/**
 * 設定ページレイアウト（Client Component）
 * styled-componentsを使用するためクライアントコンポーネント化
 */

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Header } from '@/components/layout/Header';
import {
  deleteApiKey,
  getApiKeyStatus,
  registerApiKey,
  updateApiKey,
} from '@/lib/api/apiKeys';
import DeleteIcon from '@mui/icons-material/Delete';
import LogoutIcon from '@mui/icons-material/Logout';
import WarningIcon from '@mui/icons-material/Warning';
import { AlertTitle, Box, styled, Typography } from '@mui/material';
import { signOut } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { ApiKeySection } from './ApiKeySection';
import { PreferencesSection } from './PreferencesSection';
import { ProfileSection } from './ProfileSection';
import { SettingsSidebar } from './SettingsSidebar';

interface SettingsLayoutProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export const SettingsLayout = ({ user }: SettingsLayoutProps) => {
  const [currentApiKeyStatus, setCurrentApiKeyStatus] = useState<{
    is_registered: boolean;
    masked_key?: string;
  }>({
    is_registered: false,
    masked_key: undefined,
  });
  const [isLoading, setIsLoading] = useState(true);

  // マウント時にAPIキー状態を取得（プロキシ経由でJWT認証）
  useEffect(() => {
    const fetchApiKeyStatus = async () => {
      try {
        console.log('[API KEY STATUS] Fetching status...');
        const status = await getApiKeyStatus();
        console.log('[API KEY STATUS] Status received:', status);
        setCurrentApiKeyStatus({
          is_registered: status.is_registered,
          masked_key: status.masked_key,
        });
      } catch (error) {
        console.error('[API KEY STATUS] Error fetching status:', error);
        // エラー時はデフォルト値（未登録）を維持
      } finally {
        setIsLoading(false);
      }
    };

    fetchApiKeyStatus();
  }, []);

  // APIキー登録ハンドラー
  const handleRegister = async (apiKey: string) => {
    const result = await registerApiKey(apiKey);
    setCurrentApiKeyStatus({
      is_registered: result.is_registered,
      masked_key: result.masked_key,
    });
  };

  // APIキー更新ハンドラー
  const handleUpdate = async (apiKey: string) => {
    const result = await updateApiKey(apiKey);
    setCurrentApiKeyStatus({
      is_registered: result.is_registered,
      masked_key: result.masked_key,
    });
  };

  // APIキー削除ハンドラー
  const handleDelete = async () => {
    await deleteApiKey();
    setCurrentApiKeyStatus({
      is_registered: false,
      masked_key: undefined,
    });
  };

  return (
    <RootContainer>
      {/* ヘッダー */}
      <Header user={user} />

      {/* メインレイアウト */}
      <MainLayout>
        {/* サイドバー */}
        <SettingsSidebar />

        {/* メインコンテンツ */}
        <SettingsContent>
          <SettingsContainer>
            {/* ページヘッダー */}
            <PageHeader>
              <PageTitle>設定</PageTitle>
              <PageDescription>
                アカウント情報、APIキー、環境設定を管理します
              </PageDescription>
            </PageHeader>

            {/* プロフィールセクション */}
            <ProfileSection user={user} />

            {/* APIキーセクション */}
            {!isLoading && (
              <ApiKeySection
                isRegistered={currentApiKeyStatus.is_registered}
                maskedKey={currentApiKeyStatus.masked_key}
                onRegister={handleRegister}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            )}

            {/* 環境設定セクション */}
            <PreferencesSection />

            {/* ログアウトセクション（モバイルのみ表示） */}
            <MobileLogoutSection>
              <Button
                fullWidth
                variant="outlined"
                color="primary"
                startIcon={<LogoutIcon />}
                onClick={() => signOut({ callbackUrl: '/login' })}
              >
                ログアウト
              </Button>
            </MobileLogoutSection>

            {/* Danger Zone - 危険な操作 */}
            <DangerZoneSection>
              <SectionHeader>
                <Box>
                  <DangerZoneTitle>危険な操作</DangerZoneTitle>
                  <DangerZoneDescription>
                    以下の操作は取り消すことができません
                  </DangerZoneDescription>
                </Box>
              </SectionHeader>

              {/* 警告アラート */}
              <AlertWrapper>
                <Alert severity="warning" icon={<WarningIcon />}>
                  <StyledAlertTitle>アカウント削除について</StyledAlertTitle>
                  アカウントを削除すると、すべてのレビュー履歴とAPIキーが完全に削除されます。この操作は取り消せません。
                </Alert>
              </AlertWrapper>

              <Button
                fullWidth
                variant="contained"
                color="error"
                startIcon={<DeleteIcon />}
                disabled // MVP版では非活性
              >
                アカウントを削除
              </Button>
            </DangerZoneSection>
          </SettingsContainer>
        </SettingsContent>
      </MainLayout>
    </RootContainer>
  );
};

const RootContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
});

const MainLayout = styled(Box)(({ theme }) => ({
  display: 'flex',
  flex: 1,
  overflow: 'hidden', // 子要素の独立スクロールを有効化
  backgroundColor: theme.palette.grey[50],
}));

const SettingsContent = styled(Box)(({ theme }) => ({
  flex: 1,
  marginLeft: '280px', // サイドバー幅分のマージン（fixedサイドバー対応）
  marginTop: '64px', // Headerの高さ分の上部余白（固定ヘッダー対応）
  overflowY: 'auto',
  padding: theme.spacing(4),
  [theme.breakpoints.down('md')]: {
    marginLeft: 0, // モバイルではマージン不要
    marginTop: '64px', // モバイルでもHeaderの高さ分
  },
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2),
  },
}));

const SettingsContainer = styled(Box)(({ theme }) => ({
  maxWidth: 800,
  margin: '0 auto',
}));

const PageHeader = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
}));

const PageTitle = styled(Typography)(({ theme }) => ({
  fontSize: '2.25rem',
  fontWeight: 700,
  marginBottom: theme.spacing(3),
  [theme.breakpoints.down('xs')]: {
    fontSize: '1.875rem',
  },
})) as typeof Typography;

const PageDescription = styled(Typography)(({ theme }) => ({
  fontSize: '1.125rem',
  color: theme.palette.grey[600],
  lineHeight: 1.625,
})) as typeof Typography;

const DangerZoneSection = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.error[50],
  borderRadius: theme.spacing(2),
  padding: theme.spacing(6),
  boxShadow: '0 1px 3px 0 rgba(59, 130, 246, 0.1)',
  marginBottom: theme.spacing(6),
  border: `2px solid ${theme.palette.error[300]}`,
  [theme.breakpoints.down('sm')]: {
    padding: `${theme.spacing(3)} ${theme.spacing(2)}`,
  },
}));

const SectionHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: theme.spacing(5),
  paddingBottom: theme.spacing(4),
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
}));

const DangerZoneTitle = styled(Typography)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  color: theme.palette.error[700],
})) as typeof Typography;

const DangerZoneDescription = styled(Typography)(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.grey[600],
  lineHeight: 1.625,
})) as typeof Typography;

const MobileLogoutSection = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(6),
  display: 'none', // デスクトップでは非表示
  [theme.breakpoints.down('md')]: {
    display: 'block', // モバイルで表示
  },
}));

const AlertWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
}));

const StyledAlertTitle = styled(AlertTitle)(({ theme }) => ({
  fontWeight: 600,
})) as typeof AlertTitle;
