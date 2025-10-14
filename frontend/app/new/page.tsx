'use client';

import { useSession, signOut } from 'next-auth/react';
import { Box, Button, Container, Typography, Paper } from '@mui/material';
import { useRouter } from 'next/navigation';

const NewPage = () => {
  const { data: session, status } = useSession();
  const router = useRouter();

  const handleSignOut = () => {
    signOut({ callbackUrl: '/login' });
  };

  const handleBackToLogin = () => {
    router.push('/login');
  };

  return (
    <Container maxWidth="md">
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          py: 4,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: 4,
            width: '100%',
            border: '1px solid #E5E7EB',
            borderRadius: 3,
          }}
        >
          <Typography
            variant="h4"
            component="h1"
            sx={{ mb: 3, fontWeight: 600 }}
          >
            認証状態確認ページ（暫定）
          </Typography>

          <Box
            sx={{
              mb: 4,
              p: 3,
              backgroundColor: '#F9FAFB',
              borderRadius: 2,
              border: '1px solid #E5E7EB',
            }}
            data-testid="session-status"
          >
            <Typography
              variant="body2"
              sx={{ mb: 2, color: '#6B7280', fontWeight: 500 }}
            >
              セッション状態:
            </Typography>

            {status === 'loading' && (
              <Typography variant="body1" sx={{ color: '#374151' }}>
                読み込み中...
              </Typography>
            )}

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

            {status === 'authenticated' && session && (
              <Box>
                <Typography
                  variant="h6"
                  sx={{ color: '#10B981', fontWeight: 600, mb: 3 }}
                >
                  ✅ 認証成功
                </Typography>

                <Box
                  sx={{
                    mb: 3,
                    p: 2,
                    backgroundColor: 'white',
                    borderRadius: 1,
                    border: '1px solid #E5E7EB',
                  }}
                >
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
                  <Box
                    component="pre"
                    sx={{
                      fontSize: '0.875rem',
                      backgroundColor: '#F9FAFB',
                      p: 2,
                      borderRadius: 1,
                      overflow: 'auto',
                      fontFamily: 'monospace',
                    }}
                  >
                    {JSON.stringify(session.user, null, 2)}
                  </Box>
                </Box>

                <Box
                  sx={{
                    mb: 3,
                    p: 2,
                    backgroundColor: 'white',
                    borderRadius: 1,
                    border: '1px solid #E5E7EB',
                  }}
                >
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
                  <Box
                    component="pre"
                    sx={{
                      fontSize: '0.875rem',
                      backgroundColor: '#F9FAFB',
                      p: 2,
                      borderRadius: 1,
                      overflow: 'auto',
                      fontFamily: 'monospace',
                    }}
                  >
                    {JSON.stringify(session, null, 2)}
                  </Box>
                </Box>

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
          </Box>

          <Box
            sx={{
              p: 3,
              backgroundColor: '#FEF3C7',
              borderRadius: 2,
              border: '1px solid #FCD34D',
            }}
          >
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
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default NewPage;
