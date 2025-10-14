'use client';

import { useSession, signOut } from 'next-auth/react';
import { Box, Button, Container, Typography, Paper } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useRouter } from 'next/navigation';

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
 * 情報バナー
 */
const InfoBanner = styled(Box)({
  padding: '24px',
  backgroundColor: '#FEF3C7',
  borderRadius: '8px',
  border: '1px solid #FCD34D',
});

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
        <Typography variant="h4" component="h1" sx={{ mb: 3, fontWeight: 600 }}>
          認証状態確認ページ（暫定）
        </Typography>

        <SessionStatusBox data-testid="session-status">
          <Typography
            variant="body2"
            sx={{ mb: 2, color: '#6B7280', fontWeight: 500 }}
          >
            セッション状態:
          </Typography>

          {/* ローディング中 */}
          {status === 'loading' && (
            <Typography variant="body1" sx={{ color: '#374151' }}>
              読み込み中...
            </Typography>
          )}

          {/* 未認証（ゲストモード） */}
          {status === 'unauthenticated' && (
            <Box>
              <Typography
                variant="h6"
                sx={{ color: '#EF4444', fontWeight: 600, mb: 2 }}
              >
                ❌ 未認証（ゲストモード）
              </Typography>
              <Typography variant="body2" sx={{ color: '#6B7280', mb: 2 }}>
                現在ログインしていません。
              </Typography>
              <Button
                variant="outlined"
                onClick={handleBackToLogin}
                sx={{ textTransform: 'none' }}
                data-testid="back-to-login-button"
              >
                ログインページへ戻る
              </Button>
            </Box>
          )}

          {/* 認証成功 */}
          {status === 'authenticated' && session && (
            <Box>
              <Typography
                variant="h6"
                sx={{ color: '#10B981', fontWeight: 600, mb: 3 }}
              >
                ✅ 認証成功
              </Typography>

              {/* ユーザー情報 */}
              <UserInfoBox>
                <Typography
                  variant="body2"
                  sx={{
                    color: '#6B7280',
                    fontWeight: 500,
                    mb: 1,
                  }}
                >
                  ユーザー情報:
                </Typography>
                <CodeBlock>{JSON.stringify(session.user, null, 2)}</CodeBlock>
              </UserInfoBox>

              {/* セッション全体 */}
              <UserInfoBox>
                <Typography
                  variant="body2"
                  sx={{
                    color: '#6B7280',
                    fontWeight: 500,
                    mb: 1,
                  }}
                >
                  セッション全体:
                </Typography>
                <CodeBlock>{JSON.stringify(session, null, 2)}</CodeBlock>
              </UserInfoBox>

              {/* ログアウトボタン */}
              <Button
                variant="contained"
                color="error"
                onClick={handleSignOut}
                sx={{ textTransform: 'none' }}
                data-testid="logout-button"
              >
                ログアウト
              </Button>
            </Box>
          )}
        </SessionStatusBox>

        {/* 情報バナー */}
        <InfoBanner>
          <Typography
            variant="body2"
            sx={{ color: '#92400E', fontWeight: 500, mb: 1 }}
          >
            💡 このページについて
          </Typography>
          <Typography variant="body2" sx={{ color: '#92400E' }}>
            これは認証が正しく機能しているか確認するための暫定ページです。
            <br />
            Phase 3 完了後、実際のコードレビューページに置き換えられます。
          </Typography>
        </InfoBanner>
      </SessionPaper>
    </PageContainer>
  );
};

export default NewPage;
