'use client';

import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Box } from '@mui/material';

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

const CodeIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="40" height="40">
    <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" />
  </svg>
);

const ShieldCheckIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16">
    <path
      fillRule="evenodd"
      d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
      clipRule="evenodd"
    />
  </svg>
);

const LoginPage = () => {
  const router = useRouter();

  const handleGoogleSignIn = () => {
    signIn('google', { callbackUrl: '/new' });
  };

  const handleGuestAccess = () => {
    router.push('/new');
  };

  return (
    <>
      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(50px, -50px) scale(1.1); }
            66% { transform: translate(-30px, 30px) scale(0.9); }
          }

          @keyframes fadeInUp {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}
      </style>
      <Box
        sx={{
          display: 'flex',
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #0A1929 0%, #4C1D95 100%)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Animated Background Shapes */}
        <Box
          sx={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            overflow: 'hidden',
            zIndex: 0,
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              width: '300px',
              height: '300px',
              borderRadius: '50%',
              background: '#60A5FA',
              opacity: 0.1,
              top: '10%',
              left: '10%',
              animation: 'float 20s infinite ease-in-out',
              animationDelay: '0s',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              width: '200px',
              height: '200px',
              borderRadius: '50%',
              background: '#C084FC',
              opacity: 0.1,
              top: '60%',
              right: '15%',
              animation: 'float 20s infinite ease-in-out',
              animationDelay: '5s',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              width: '150px',
              height: '150px',
              borderRadius: '50%',
              background: '#93C5FD',
              opacity: 0.1,
              bottom: '20%',
              left: '20%',
              animation: 'float 20s infinite ease-in-out',
              animationDelay: '10s',
            }}
          />
        </Box>

        {/* Main Content */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: { xs: 3, sm: 6 },
          }}
        >
          <Box
            sx={{
              backgroundColor: 'white',
              borderRadius: '24px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              padding: { xs: 4, sm: 6, md: 8 },
              maxWidth: '480px',
              width: '100%',
              textAlign: 'center',
              animation: 'fadeInUp 0.6s ease-out',
            }}
          >
            {/* Logo Section */}
            <Box sx={{ mb: 5 }} data-testid="login-logo">
              <Box
                sx={{
                  width: '80px',
                  height: '80px',
                  margin: '0 auto 16px',
                  background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)',
                  borderRadius: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  boxShadow:
                    '0 20px 25px -5px rgba(59, 130, 246, 0.1), 0 8px 10px -6px rgba(59, 130, 246, 0.1)',
                }}
              >
                <CodeIcon />
              </Box>
              <h1
                style={{
                  fontSize: '1.875rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  marginBottom: '8px',
                  letterSpacing: '-0.025em',
                }}
              >
                AI Code Reviewer
              </h1>
              <p
                style={{
                  fontSize: '1rem',
                  color: '#64748B',
                  lineHeight: 1.625,
                }}
              >
                AIによる高度なコードレビューで
                <br />
                コード品質を向上
              </p>
            </Box>

            {/* Welcome Section */}
            <Box sx={{ mb: 5 }}>
              <h2
                style={{
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  marginBottom: '12px',
                }}
              >
                ようこそ
              </h2>
              <p
                style={{
                  fontSize: '1rem',
                  color: '#64748B',
                  lineHeight: 1.625,
                  marginBottom: '24px',
                }}
              >
                Googleアカウントでログインして、
                <br />
                すべての機能を利用しましょう
              </p>

              {/* Features List */}
              <Box
                component="ul"
                sx={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  textAlign: 'left',
                }}
                data-testid="feature-list"
              >
                <Box
                  component="li"
                  sx={{
                    display: 'flex',
                    alignItems: 'start',
                    gap: '12px',
                    mb: 2,
                    p: 2,
                    backgroundColor: '#F8FAFC',
                    borderRadius: '12px',
                    borderLeft: '3px solid #60A5FA',
                  }}
                >
                  <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>🤖</span>
                  <Box>
                    <div
                      style={{
                        fontSize: '1rem',
                        fontWeight: 600,
                        color: '#0F172A',
                        marginBottom: '4px',
                      }}
                    >
                      2種類のAIモデル
                    </div>
                    <div
                      style={{
                        fontSize: '0.875rem',
                        color: '#64748B',
                        lineHeight: 1.625,
                      }}
                    >
                      TinySwallow-1.5B（オンデバイス）とGPT-4o（クラウド）から選択可能
                    </div>
                  </Box>
                </Box>
                <Box
                  component="li"
                  sx={{
                    display: 'flex',
                    alignItems: 'start',
                    gap: '12px',
                    mb: 2,
                    p: 2,
                    backgroundColor: '#F8FAFC',
                    borderRadius: '12px',
                    borderLeft: '3px solid #60A5FA',
                  }}
                >
                  <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>📝</span>
                  <Box>
                    <div
                      style={{
                        fontSize: '1rem',
                        fontWeight: 600,
                        color: '#0F172A',
                        marginBottom: '4px',
                      }}
                    >
                      レビュー履歴の保存
                    </div>
                    <div
                      style={{
                        fontSize: '0.875rem',
                        color: '#64748B',
                        lineHeight: 1.625,
                      }}
                    >
                      過去のレビューをいつでも検索・参照できます
                    </div>
                  </Box>
                </Box>
                <Box
                  component="li"
                  sx={{
                    display: 'flex',
                    alignItems: 'start',
                    gap: '12px',
                    mb: 0,
                    p: 2,
                    backgroundColor: '#F8FAFC',
                    borderRadius: '12px',
                    borderLeft: '3px solid #60A5FA',
                  }}
                >
                  <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>🔒</span>
                  <Box>
                    <div
                      style={{
                        fontSize: '1rem',
                        fontWeight: 600,
                        color: '#0F172A',
                        marginBottom: '4px',
                      }}
                    >
                      セキュアなAPIキー管理
                    </div>
                    <div
                      style={{
                        fontSize: '0.875rem',
                        color: '#64748B',
                        lineHeight: 1.625,
                      }}
                    >
                      OpenAI APIキーは暗号化して安全に保存されます
                    </div>
                  </Box>
                </Box>
              </Box>
            </Box>

            {/* Google Login Button */}
            <Box sx={{ mb: 3 }}>
              <button
                onClick={handleGoogleSignIn}
                data-testid="google-login-button"
                style={{
                  width: '100%',
                  height: '56px',
                  backgroundColor: 'white',
                  border: '2px solid #CBD5E1',
                  borderRadius: '16px',
                  fontSize: '1.125rem',
                  fontWeight: 500,
                  color: '#334155',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow:
                    '0 1px 3px 0 rgba(59, 130, 246, 0.1), 0 1px 2px -1px rgba(59, 130, 246, 0.1)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#F8FAFC';
                  e.currentTarget.style.borderColor = '#60A5FA';
                  e.currentTarget.style.boxShadow =
                    '0 10px 15px -3px rgba(59, 130, 246, 0.1), 0 4px 6px -4px rgba(59, 130, 246, 0.1)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'white';
                  e.currentTarget.style.borderColor = '#CBD5E1';
                  e.currentTarget.style.boxShadow =
                    '0 1px 3px 0 rgba(59, 130, 246, 0.1), 0 1px 2px -1px rgba(59, 130, 246, 0.1)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <GoogleIcon />
                Googleでログイン
              </button>

              {/* Security Badge */}
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  backgroundColor: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  color: '#15803D',
                  mt: 2,
                }}
                data-testid="security-badge"
              >
                <ShieldCheckIcon />
                安全な認証
              </Box>
            </Box>

            {/* Divider */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                margin: '24px 0',
                color: '#94A3B8',
                fontSize: '0.875rem',
              }}
            >
              <Box
                sx={{
                  flex: 1,
                  height: '1px',
                  backgroundColor: '#CBD5E1',
                  marginRight: '16px',
                }}
              />
              または
              <Box
                sx={{
                  flex: 1,
                  height: '1px',
                  backgroundColor: '#CBD5E1',
                  marginLeft: '16px',
                }}
              />
            </Box>

            {/* Guest Access */}
            <Box
              sx={{
                padding: '20px',
                backgroundColor: '#F0F9FF',
                border: '1px solid #BAE6FD',
                borderRadius: '12px',
                mb: 3,
              }}
            >
              <Box
                sx={{
                  fontSize: '1rem',
                  fontWeight: 600,
                  color: '#0F172A',
                  mb: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                <span>🚀</span>
                ゲストとして続ける
              </Box>
              <p
                style={{
                  fontSize: '0.875rem',
                  color: '#334155',
                  lineHeight: 1.625,
                  marginBottom: '16px',
                }}
              >
                ログインせずにTinySwallow-1.5Bを使用できます
                <br />
                （履歴は保存されません）
              </p>
              <button
                onClick={handleGuestAccess}
                data-testid="guest-access-button"
                style={{
                  width: '100%',
                  height: '48px',
                  backgroundColor: '#0EA5E9',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '1rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition:
                    'background-color 150ms cubic-bezier(0.4, 0, 0.2, 1)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#0284C7';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#0EA5E9';
                }}
              >
                ゲストで始める
              </button>
            </Box>

            {/* Footer */}
            <Box
              sx={{
                mt: 3,
                pt: 3,
                borderTop: '1px solid #E2E8F0',
              }}
            >
              <p
                style={{
                  fontSize: '0.75rem',
                  color: '#94A3B8',
                  lineHeight: 1.625,
                  marginBottom: '12px',
                }}
              >
                ログインすることで、
                <a
                  href="#"
                  style={{
                    color: '#2563EB',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.textDecoration = 'underline';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.textDecoration = 'none';
                  }}
                >
                  利用規約
                </a>
                と
                <a
                  href="#"
                  style={{
                    color: '#2563EB',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.textDecoration = 'underline';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.textDecoration = 'none';
                  }}
                >
                  プライバシーポリシー
                </a>
                に同意したものとみなされます
              </p>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <a
                  href="#"
                  style={{
                    fontSize: '0.75rem',
                    color: '#2563EB',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.textDecoration = 'underline';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.textDecoration = 'none';
                  }}
                >
                  ヘルプ
                </a>
                <a
                  href="#"
                  style={{
                    fontSize: '0.75rem',
                    color: '#2563EB',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.textDecoration = 'underline';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.textDecoration = 'none';
                  }}
                >
                  お問い合わせ
                </a>
                <a
                  href="#"
                  style={{
                    fontSize: '0.75rem',
                    color: '#2563EB',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.textDecoration = 'underline';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.textDecoration = 'none';
                  }}
                >
                  ドキュメント
                </a>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </>
  );
};

export default LoginPage;
