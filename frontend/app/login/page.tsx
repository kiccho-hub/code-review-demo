'use client';

import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Box } from '@mui/material';

const GoogleIcon = () => (
  <svg className="google-icon" viewBox="0 0 24 24" width="24" height="24">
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
    <path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
  </svg>
);

const SecurityIcon = () => (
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
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        margin: 0,
        background:
          'linear-gradient(135deg, rgb(30, 58, 138) 0%, rgb(67, 56, 202) 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Background Animation */}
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
            opacity: 0.1,
            background: 'rgb(96, 165, 250)',
            top: '10%',
            left: '10%',
            animation: 'float 20s infinite ease-in-out',
            '@keyframes float': {
              '0%, 100%': {
                transform: 'translate(0, 0) scale(1)',
              },
              '33%': {
                transform: 'translate(50px, -50px) scale(1.1)',
              },
              '66%': {
                transform: 'translate(-30px, 30px) scale(0.9)',
              },
            },
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            opacity: 0.1,
            background: 'rgb(167, 139, 250)',
            top: '60%',
            right: '15%',
            animation: 'float 20s infinite ease-in-out 5s',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            width: '150px',
            height: '150px',
            borderRadius: '50%',
            opacity: 0.1,
            background: 'rgb(147, 197, 253)',
            bottom: '20%',
            left: '20%',
            animation: 'float 20s infinite ease-in-out 10s',
          }}
        />
      </Box>

      {/* Login Container */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 3,
        }}
      >
        <Box
          sx={{
            backgroundColor: 'white',
            borderRadius: 4,
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            padding: { xs: 4, sm: 6 },
            maxWidth: '480px',
            width: '100%',
            textAlign: 'center',
          }}
        >
          {/* Logo Section */}
          <Box sx={{ mb: 4 }}>
            <Box
              sx={{
                width: '80px',
                height: '80px',
                margin: '0 auto 16px',
                background:
                  'linear-gradient(135deg, rgb(59, 130, 246), rgb(139, 92, 246))',
                borderRadius: 4,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
              }}
            >
              <CodeIcon />
            </Box>
            <h1
              style={{
                fontSize: '1.875rem',
                fontWeight: 700,
                color: 'rgb(17, 24, 39)',
                marginBottom: '8px',
              }}
            >
              AI Code Reviewer
            </h1>
            <p
              style={{
                fontSize: '1rem',
                color: 'rgb(75, 85, 99)',
                lineHeight: 1.625,
              }}
            >
              AIによる高度なコードレビューで
              <br />
              コード品質を向上
            </p>
          </Box>

          {/* Welcome Section */}
          <Box sx={{ mb: 4 }}>
            <h2
              style={{
                fontSize: '1.5rem',
                fontWeight: 700,
                color: 'rgb(17, 24, 39)',
                marginBottom: '12px',
              }}
            >
              ようこそ
            </h2>
            <p
              style={{
                fontSize: '1rem',
                color: 'rgb(75, 85, 99)',
                lineHeight: 1.625,
                marginBottom: '24px',
              }}
            >
              Googleアカウントでログインして、すべての機能を利用しましょう
            </p>

            {/* Features List */}
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '24px 0',
                textAlign: 'left',
              }}
            >
              <li
                style={{
                  display: 'flex',
                  alignItems: 'start',
                  gap: '12px',
                  marginBottom: '16px',
                  padding: '16px',
                  backgroundColor: 'rgb(249, 250, 251)',
                  borderRadius: '8px',
                  borderLeft: '3px solid rgb(96, 165, 250)',
                }}
              >
                <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>🤖</span>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 600,
                      color: 'rgb(17, 24, 39)',
                      marginBottom: '4px',
                    }}
                  >
                    2種類のAIモデル
                  </div>
                  <div
                    style={{
                      fontSize: '0.875rem',
                      color: 'rgb(75, 85, 99)',
                      lineHeight: 1.625,
                    }}
                  >
                    TinySwallow-1.5B（オンデバイス）とGPT-4o（クラウド）から選択可能
                  </div>
                </div>
              </li>
              <li
                style={{
                  display: 'flex',
                  alignItems: 'start',
                  gap: '12px',
                  marginBottom: '16px',
                  padding: '16px',
                  backgroundColor: 'rgb(249, 250, 251)',
                  borderRadius: '8px',
                  borderLeft: '3px solid rgb(96, 165, 250)',
                }}
              >
                <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>📝</span>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 600,
                      color: 'rgb(17, 24, 39)',
                      marginBottom: '4px',
                    }}
                  >
                    レビュー履歴の保存
                  </div>
                  <div
                    style={{
                      fontSize: '0.875rem',
                      color: 'rgb(75, 85, 99)',
                      lineHeight: 1.625,
                    }}
                  >
                    過去のレビューをいつでも検索・参照できます
                  </div>
                </div>
              </li>
              <li
                style={{
                  display: 'flex',
                  alignItems: 'start',
                  gap: '12px',
                  padding: '16px',
                  backgroundColor: 'rgb(249, 250, 251)',
                  borderRadius: '8px',
                  borderLeft: '3px solid rgb(96, 165, 250)',
                }}
              >
                <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>🔒</span>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 600,
                      color: 'rgb(17, 24, 39)',
                      marginBottom: '4px',
                    }}
                  >
                    セキュアなAPIキー管理
                  </div>
                  <div
                    style={{
                      fontSize: '0.875rem',
                      color: 'rgb(75, 85, 99)',
                      lineHeight: 1.625,
                    }}
                  >
                    OpenAI APIキーは暗号化して安全に保存されます
                  </div>
                </div>
              </li>
            </ul>
          </Box>

          {/* Login Actions */}
          <Box sx={{ mb: 3 }}>
            <button
              onClick={handleGoogleSignIn}
              style={{
                width: '100%',
                height: '56px',
                backgroundColor: 'white',
                border: '2px solid rgb(209, 213, 219)',
                borderRadius: '12px',
                fontSize: '1.125rem',
                fontWeight: 500,
                color: 'rgb(55, 65, 81)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgb(249, 250, 251)';
                e.currentTarget.style.borderColor = 'rgb(96, 165, 250)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow =
                  '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white';
                e.currentTarget.style.borderColor = 'rgb(209, 213, 219)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow =
                  '0 1px 2px 0 rgba(0, 0, 0, 0.05)';
              }}
            >
              <GoogleIcon />
              Googleでログイン
            </button>

            {/* Security Badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                backgroundColor: 'rgb(240, 253, 244)',
                border: '1px solid rgb(187, 247, 208)',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                color: 'rgb(21, 128, 61)',
                marginTop: '16px',
              }}
            >
              <SecurityIcon />
              安全な認証
            </div>
          </Box>

          {/* Divider */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              margin: '24px 0',
              color: 'rgb(107, 114, 128)',
              fontSize: '0.875rem',
            }}
          >
            <div
              style={{
                flex: 1,
                height: '1px',
                backgroundColor: 'rgb(209, 213, 219)',
                marginRight: '16px',
              }}
            />
            または
            <div
              style={{
                flex: 1,
                height: '1px',
                backgroundColor: 'rgb(209, 213, 219)',
                marginLeft: '16px',
              }}
            />
          </div>

          {/* Guest Access */}
          <Box
            sx={{
              padding: 2.5,
              backgroundColor: 'rgb(239, 246, 255)',
              border: '1px solid rgb(191, 219, 254)',
              borderRadius: 2,
              mb: 3,
            }}
          >
            <div
              style={{
                fontSize: '1rem',
                fontWeight: 600,
                color: 'rgb(17, 24, 39)',
                marginBottom: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <span>🚀</span>
              ゲストとして続ける
            </div>
            <p
              style={{
                fontSize: '0.875rem',
                color: 'rgb(55, 65, 81)',
                lineHeight: 1.625,
                marginBottom: '16px',
              }}
            >
              ログインせずにTinySwallow-1.5Bを使用できます（履歴は保存されません）
            </p>
            <button
              onClick={handleGuestAccess}
              style={{
                width: '100%',
                height: '48px',
                backgroundColor: 'rgb(59, 130, 246)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '1rem',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'background-color 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgb(37, 99, 235)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgb(59, 130, 246)';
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
              borderTop: '1px solid rgb(229, 231, 235)',
            }}
          >
            <p
              style={{
                fontSize: '0.875rem',
                color: 'rgb(107, 114, 128)',
                lineHeight: 1.625,
                marginBottom: '12px',
              }}
            >
              ログインすることで、
              <a
                href="#"
                style={{
                  color: 'rgb(37, 99, 235)',
                  textDecoration: 'none',
                }}
              >
                利用規約
              </a>
              と
              <a
                href="#"
                style={{
                  color: 'rgb(37, 99, 235)',
                  textDecoration: 'none',
                }}
              >
                プライバシーポリシー
              </a>
              に同意したものとみなされます。
            </p>
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '16px',
                flexWrap: 'wrap',
              }}
            >
              <a
                href="#"
                style={{
                  fontSize: '0.875rem',
                  color: 'rgb(37, 99, 235)',
                  textDecoration: 'none',
                }}
              >
                ヘルプ
              </a>
              <a
                href="#"
                style={{
                  fontSize: '0.875rem',
                  color: 'rgb(37, 99, 235)',
                  textDecoration: 'none',
                }}
              >
                お問い合わせ
              </a>
              <a
                href="#"
                style={{
                  fontSize: '0.875rem',
                  color: 'rgb(37, 99, 235)',
                  textDecoration: 'none',
                }}
              >
                ドキュメント
              </a>
            </div>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default LoginPage;
