'use client';

import { Box, Button, Container, Paper, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

/**
 * 認証状態確認ページコンポーネント（暫定）
 * Phase 3 完了後、実際のコードレビューページに置き換えられる
 */
const NewPage = () => {
  const { data: session, status } = useSession();
  const router = useRouter();

  /**
   * ログアウトハンドラー
   */
  const handleSignOut = () => {
    signOut({ callbackUrl: '/login' });
  };

  /**
   * ログインページに戻るハンドラー
   */
  const handleBackToLogin = () => {
    router.push('/login');
  };

  return (
    <PageContainer maxWidth="md">
      <SessionPaper>
        <PageTitle variant="h4" component="h1">
          認証状態確認ページ（暫定）
        </PageTitle>

        <SessionStatusBox data-testid="session-status">
          <StatusLabel variant="body2">セッション状態:</StatusLabel>

          {/* ローディング中 */}
          {status === 'loading' && (
            <StatusText variant="body1">読み込み中...</StatusText>
          )}

          {/* 未認証（ゲストモード） */}
          {status === 'unauthenticated' && (
            <Box>
              <UnauthenticatedTitle variant="h6">
                ❌ 未認証（ゲストモード）
              </UnauthenticatedTitle>
              <UnauthenticatedText variant="body2">
                現在ログインしていません。
              </UnauthenticatedText>
              <BackToLoginButton
                variant="outlined"
                onClick={handleBackToLogin}
                data-testid="back-to-login-button"
              >
                ログインページへ戻る
              </BackToLoginButton>
            </Box>
          )}

          {/* 認証成功 */}
          {status === 'authenticated' && session && (
            <Box>
              <AuthenticatedTitle variant="h6">✅ 認証成功</AuthenticatedTitle>

              {/* ユーザー情報 */}
              <UserInfoBox>
                <UserInfoLabel variant="body2">ユーザー情報:</UserInfoLabel>
                <CodeBlock>{JSON.stringify(session.user, null, 2)}</CodeBlock>
              </UserInfoBox>

              {/* セッション全体 */}
              <UserInfoBox>
                <UserInfoLabel variant="body2">セッション全体:</UserInfoLabel>
                <CodeBlock>{JSON.stringify(session, null, 2)}</CodeBlock>
              </UserInfoBox>

              {/* ログアウトボタン */}
              <LogoutButton
                variant="contained"
                color="error"
                onClick={handleSignOut}
                data-testid="logout-button"
              >
                ログアウト
              </LogoutButton>
            </Box>
          )}
        </SessionStatusBox>

        {/* 情報バナー */}
        <InfoBanner>
          <InfoBannerTitle variant="body2">
            💡 このページについて
          </InfoBannerTitle>
          <InfoBannerText variant="body2">
            これは認証が正しく機能しているか確認するための暫定ページです。
            <br />
            Phase 3 完了後、実際のコードレビューページに置き換えられます。
          </InfoBannerText>
        </InfoBanner>
      </SessionPaper>
    </PageContainer>
  );
};

export default NewPage;

// Styled Components（メインコンポーネントの下に配置）

/**
 * ページ全体のコンテナ
 */
const PageContainer = styled(Container)({
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  paddingTop: '32px',
  paddingBottom: '32px',
});

/**
 * セッション情報を表示するPaper
 */
const SessionPaper = styled(Paper)({
  padding: '32px',
  width: '100%',
  border: '1px solid #E5E7EB',
  borderRadius: '12px',
  boxShadow: 'none',
});

/**
 * ページタイトル
 */
const PageTitle = styled(Typography)(({ theme }) => ({
  marginBottom: theme.spacing(3),
  fontWeight: 600,
})) as typeof Typography;

/**
 * セッションステータスボックス
 */
const SessionStatusBox = styled(Box)({
  marginBottom: '32px',
  padding: '24px',
  backgroundColor: '#F9FAFB',
  borderRadius: '8px',
  border: '1px solid #E5E7EB',
});

/**
 * ステータスラベル
 */
const StatusLabel = styled(Typography)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  color: '#6B7280',
  fontWeight: 500,
})) as typeof Typography;

/**
 * ステータステキスト
 */
const StatusText = styled(Typography)({
  color: '#374151',
}) as typeof Typography;

/**
 * 未認証タイトル
 */
const UnauthenticatedTitle = styled(Typography)(({ theme }) => ({
  color: '#EF4444',
  fontWeight: 600,
  marginBottom: theme.spacing(2),
})) as typeof Typography;

/**
 * 未認証テキスト
 */
const UnauthenticatedText = styled(Typography)(({ theme }) => ({
  color: '#6B7280',
  marginBottom: theme.spacing(2),
})) as typeof Typography;

/**
 * ログインページに戻るボタン
 */
const BackToLoginButton = styled(Button)({
  textTransform: 'none',
});

/**
 * 認証成功タイトル
 */
const AuthenticatedTitle = styled(Typography)(({ theme }) => ({
  color: '#10B981',
  fontWeight: 600,
  marginBottom: theme.spacing(3),
})) as typeof Typography;

/**
 * ユーザー情報ボックス
 */
const UserInfoBox = styled(Box)({
  marginBottom: '24px',
  padding: '16px',
  backgroundColor: 'white',
  borderRadius: '4px',
  border: '1px solid #E5E7EB',
});

/**
 * ユーザー情報ラベル
 */
const UserInfoLabel = styled(Typography)(({ theme }) => ({
  color: '#6B7280',
  fontWeight: 500,
  marginBottom: theme.spacing(1),
})) as typeof Typography;

/**
 * コードブロック（JSON表示用）
 */
const CodeBlock = styled('pre')({
  fontSize: '0.875rem',
  backgroundColor: '#F9FAFB',
  padding: '16px',
  borderRadius: '4px',
  overflow: 'auto',
  fontFamily: 'monospace',
  margin: 0,
});

/**
 * ログアウトボタン
 */
const LogoutButton = styled(Button)({
  textTransform: 'none',
});

/**
 * 情報バナー
 */
const InfoBanner = styled(Box)({
  padding: '24px',
  backgroundColor: '#FEF3C7',
  borderRadius: '8px',
  border: '1px solid #FCD34D',
});

/**
 * 情報バナータイトル
 */
const InfoBannerTitle = styled(Typography)(({ theme }) => ({
  color: '#92400E',
  fontWeight: 500,
  marginBottom: theme.spacing(1),
})) as typeof Typography;

/**
 * 情報バナーテキスト
 */
const InfoBannerText = styled(Typography)({
  color: '#92400E',
}) as typeof Typography;
