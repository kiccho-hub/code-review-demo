'use client';

/**
 * 設定ページレイアウト（Client Component）
 * styled-componentsを使用するためクライアントコンポーネント化
 */

import DeleteIcon from '@mui/icons-material/Delete';
import LogoutIcon from '@mui/icons-material/Logout';
import WarningIcon from '@mui/icons-material/Warning';
import {
  AlertTitle,
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Button as MuiButton,
  styled,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { useEffect, useRef, useState } from 'react';
import { Header } from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import { Alert } from '@/components/ui/Alert';
import Banner from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { useNetworkState } from '@/hooks/useNetworkState';
import { useToast } from '@/hooks/useToast';
import { deleteApiKey, registerApiKey, updateApiKey } from '@/lib/api/apiKeys';
import { deleteUser } from '@/lib/api/users';
import { ROUTES } from '@/lib/constants';
import { ApiKeySection } from '../api-key';
import { ProfileSection } from '../profile';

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

const SettingsLayout = ({ user, initialApiKeyStatus }: SettingsLayoutProps) => {
  // ネットワーク状態監視
  const isOnline = useNetworkState();
  const { showToast } = useToast();
  const prevOnlineRef = useRef<boolean>(isOnline);
  const router = useRouter();

  // サイドバー開閉状態（デフォルトでオープン、モバイルではクローズ）
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [isSidebarOpen, setIsSidebarOpen] = useState(!isMobile);

  // SSRから受け取った初期データで状態を初期化
  const [currentApiKeyStatus, setCurrentApiKeyStatus] = useState<{
    is_registered: boolean;
    masked_key?: string;
  }>(initialApiKeyStatus);

  // アカウント削除用のstate
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // オンライン復帰時のToast表示
  useEffect(() => {
    if (prevOnlineRef.current === false && isOnline === true) {
      showToast('オンラインに戻りました', 'success');
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, showToast]);

  // APIキー登録ハンドラー
  const handleRegister = async (apiKey: string) => {
    if (!isOnline) {
      showToast('オフライン時はAPIキーを登録できません', 'warning');
      return;
    }
    const result = await registerApiKey(apiKey);
    setCurrentApiKeyStatus({
      is_registered: result.is_registered,
      masked_key: result.masked_key,
    });
  };

  // APIキー更新ハンドラー
  const handleUpdate = async (apiKey: string) => {
    if (!isOnline) {
      showToast('オフライン時はAPIキーを更新できません', 'warning');
      return;
    }
    const result = await updateApiKey(apiKey);
    setCurrentApiKeyStatus({
      is_registered: result.is_registered,
      masked_key: result.masked_key,
    });
  };

  // APIキー削除ハンドラー
  const handleDelete = async () => {
    if (!isOnline) {
      showToast('オフライン時はAPIキーを削除できません', 'warning');
      return;
    }
    await deleteApiKey();
    setCurrentApiKeyStatus({
      is_registered: false,
      masked_key: undefined,
    });
  };

  // アカウント削除ハンドラー
  const handleDeleteAccountClick = () => {
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteAccountCancel = () => {
    setIsDeleteDialogOpen(false);
  };

  const handleDeleteAccountConfirm = async () => {
    if (!user.id) {
      alert('ユーザーIDが見つかりません。');
      return;
    }

    setIsDeleting(true);

    try {
      await deleteUser(user.id);
      setIsDeleteDialogOpen(false);

      // ログアウトしてゲスト状態に
      await signOut({ redirect: false });

      // /newページにハードリダイレクト（ゲスト状態）
      window.location.href = '/new';
    } catch (error) {
      setIsDeleting(false);
      alert(
        error instanceof Error
          ? error.message
          : 'アカウントの削除に失敗しました。もう一度お試しください。'
      );
    }
  };

  return (
    <RootContainer>
      {/* ヘッダー */}
      <Header
        user={user}
        showSidebarToggle={true}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      {/* メインレイアウト */}
      <MainLayout>
        {/* サイドバー（Settingsページ専用リンク表示） */}
        <Sidebar
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
          isAuthenticated={true}
          recentSessions={[]}
          showSettingsLinks={true}
        />

        {/* メインコンテンツ */}
        <SettingsContent isSidebarOpen={isSidebarOpen} data-scrollable="true">
          <SettingsContainer>
            {/* オフラインバナー */}
            {!isOnline && (
              <Banner
                severity="warning"
                title="オフラインモード"
                description="現在オフラインです。APIキーの登録・更新・削除はできません。"
              />
            )}

            {/* ページヘッダー */}
            <PageHeader>
              <PageTitle>設定</PageTitle>
              <PageDescription>
                アカウント情報、APIキー、環境設定を管理します
              </PageDescription>
            </PageHeader>

            {/* プロフィールセクション */}
            <Box id="profile" sx={{ scrollMarginTop: '80px' }}>
              <ProfileSection user={user} />
            </Box>

            {/* APIキーセクション */}
            <Box id="api-keys" sx={{ scrollMarginTop: '80px' }}>
              <ApiKeySection
                isRegistered={currentApiKeyStatus.is_registered}
                maskedKey={currentApiKeyStatus.masked_key}
                isOnline={isOnline}
                onRegister={handleRegister}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            </Box>

            {/* ログアウトセクション（モバイルのみ表示） */}
            <MobileLogoutSection>
              <Button
                fullWidth
                variant="outlined"
                color="primary"
                startIcon={<LogoutIcon />}
                onClick={() => signOut({ callbackUrl: ROUTES.NEW })}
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
                onClick={handleDeleteAccountClick}
              >
                アカウントを削除
              </Button>
            </DangerZoneSection>
          </SettingsContainer>
        </SettingsContent>
      </MainLayout>

      {/* アカウント削除確認ダイアログ */}
      <Dialog open={isDeleteDialogOpen} onClose={handleDeleteAccountCancel}>
        <DialogTitle>アカウント削除の確認</DialogTitle>
        <DialogContent>
          <DialogContentText>
            本当にアカウントを削除してもよろしいですか？
            <br />
            <br />
            削除されるデータ：
            <br />• プロフィール情報
            <br />• 全てのチャット履歴
            <br />• 全てのメッセージ
            <br />• 登録したAPIキー
            <br />
            <br />
            <strong>この操作は取り消せません。</strong>
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <MuiButton onClick={handleDeleteAccountCancel} disabled={isDeleting}>
            キャンセル
          </MuiButton>
          <MuiButton
            onClick={handleDeleteAccountConfirm}
            color="error"
            variant="contained"
            disabled={isDeleting}
            autoFocus
          >
            {isDeleting ? '削除中...' : '削除する'}
          </MuiButton>
        </DialogActions>
      </Dialog>
    </RootContainer>
  );
};

export default SettingsLayout;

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

const SettingsContent = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isSidebarOpen',
})<{ isSidebarOpen: boolean }>(({ theme, isSidebarOpen }) => ({
  flex: 1,
  marginLeft: isSidebarOpen ? '280px' : 0, // サイドバー開閉に応じてマージン調整
  marginTop: '64px', // Headerの高さ分の上部余白（固定ヘッダー対応）
  overflowY: 'auto',
  padding: theme.spacing(4),
  transition: 'margin-left 0.3s ease',
  [theme.breakpoints.down('md')]: {
    marginLeft: 0, // モバイルではマージン不要
    marginTop: '64px', // モバイルでもHeaderの高さ分
  },
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1.5), // モバイル: 32px → 12px
  },
}));

const SettingsContainer = styled(Box)({
  maxWidth: 800,
  margin: '0 auto',
});

const PageHeader = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(2), // モバイル: 32px → 16px
  },
}));

const PageTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h1, // theme.typographyを使用（48px）
  marginBottom: theme.spacing(3),
})) as typeof Typography;

const PageDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.h5, // theme.typographyを使用（18px）
  color: theme.palette.grey[600],
})) as typeof Typography;

const DangerZoneSection = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.error[50],
  borderRadius: theme.spacing(2),
  padding: theme.spacing(6),
  boxShadow: '0 1px 3px 0 rgba(59, 130, 246, 0.1)',
  marginBottom: theme.spacing(6),
  border: `2px solid ${theme.palette.error[300]}`,
  [theme.breakpoints.down('sm')]: {
    padding: `${theme.spacing(3)} ${theme.spacing(2)}`, // 24px 16px
    marginBottom: theme.spacing(3), // モバイル: 48px → 24px
  },
}));

const SectionHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: theme.spacing(5),
  paddingBottom: theme.spacing(4),
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(3), // モバイル: 40px → 24px
    paddingBottom: theme.spacing(2), // モバイル: 32px → 16px
  },
}));

const DangerZoneTitle = styled(Typography)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  color: theme.palette.error[700],
})) as typeof Typography;

const DangerZoneDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.grey[600],
})) as typeof Typography;

const MobileLogoutSection = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(6),
  display: 'none', // デスクトップでは非表示
  [theme.breakpoints.down('md')]: {
    display: 'block', // モバイルで表示
  },
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(3), // モバイル: 48px → 24px
  },
}));

const AlertWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(2), // モバイル: 32px → 16px
  },
}));

const StyledAlertTitle = styled(AlertTitle)({
  // AlertTitle は既にthemeのtypographyを使用しているため、fontWeightのみ上書き
  fontWeight: 600,
}) as typeof AlertTitle;
