'use client';

import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Box } from '@mui/material';

const GoogleIcon = () => (
  <svg className="google-icon" viewBox="0 0 24 24" width="20" height="20">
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
        background: '#FAFAFA',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 3,
      }}
    >
      <Box
        sx={{
          backgroundColor: 'white',
          borderRadius: 3,
          border: '1px solid #E5E7EB',
          padding: { xs: 4, sm: 6 },
          maxWidth: '420px',
          width: '100%',
        }}
      >
        {/* Logo */}
        <Box sx={{ textAlign: 'center', mb: 5 }}>
          <h1
            style={{
              fontSize: '1.75rem',
              fontWeight: 600,
              color: '#111827',
              marginBottom: '8px',
              letterSpacing: '-0.01em',
            }}
          >
            Code Reviewer
          </h1>
          <p
            style={{
              fontSize: '0.9375rem',
              color: '#6B7280',
              lineHeight: 1.5,
            }}
          >
            高品質なコードレビューで
            <br />
            開発生産性を向上
          </p>
        </Box>

        {/* Login Button */}
        <button
          onClick={handleGoogleSignIn}
          style={{
            width: '100%',
            height: '48px',
            backgroundColor: 'white',
            border: '1px solid #D1D5DB',
            borderRadius: '8px',
            fontSize: '0.9375rem',
            fontWeight: 500,
            color: '#374151',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            transition: 'all 0.15s',
            marginBottom: '16px',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#F9FAFB';
            e.currentTarget.style.borderColor = '#9CA3AF';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'white';
            e.currentTarget.style.borderColor = '#D1D5DB';
          }}
        >
          <GoogleIcon />
          Google でログイン
        </button>

        {/* Divider */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            margin: '24px 0',
            color: '#9CA3AF',
            fontSize: '0.8125rem',
          }}
        >
          <div
            style={{
              flex: 1,
              height: '1px',
              backgroundColor: '#E5E7EB',
              marginRight: '12px',
            }}
          />
          または
          <div
            style={{
              flex: 1,
              height: '1px',
              backgroundColor: '#E5E7EB',
              marginLeft: '12px',
            }}
          />
        </div>

        {/* Guest Access */}
        <button
          onClick={handleGuestAccess}
          style={{
            width: '100%',
            height: '48px',
            backgroundColor: 'white',
            border: '1px solid #D1D5DB',
            borderRadius: '8px',
            fontSize: '0.9375rem',
            fontWeight: 500,
            color: '#374151',
            cursor: 'pointer',
            transition: 'all 0.15s',
            marginBottom: '32px',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#F9FAFB';
            e.currentTarget.style.borderColor = '#9CA3AF';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'white';
            e.currentTarget.style.borderColor = '#D1D5DB';
          }}
        >
          ゲストとして続ける
        </button>

        {/* Features */}
        <Box sx={{ mb: 4 }}>
          <p
            style={{
              fontSize: '0.8125rem',
              color: '#6B7280',
              marginBottom: '12px',
            }}
          >
            ログインすると利用できる機能:
          </p>
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              fontSize: '0.8125rem',
              color: '#6B7280',
              lineHeight: 1.8,
            }}
          >
            <li style={{ paddingLeft: '16px', position: 'relative' }}>
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  color: '#111827',
                }}
              >
                •
              </span>
              GPT-4o による高度な分析
            </li>
            <li style={{ paddingLeft: '16px', position: 'relative' }}>
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  color: '#111827',
                }}
              >
                •
              </span>
              レビュー履歴の保存・検索
            </li>
            <li style={{ paddingLeft: '16px', position: 'relative' }}>
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  color: '#111827',
                }}
              >
                •
              </span>
              最大 20,000 文字まで対応
            </li>
          </ul>
        </Box>

        {/* Footer */}
        <div
          style={{
            paddingTop: '24px',
            borderTop: '1px solid #E5E7EB',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              fontSize: '0.75rem',
              color: '#9CA3AF',
              lineHeight: 1.6,
            }}
          >
            ログインすることで、
            <a
              href="#"
              style={{
                color: '#6B7280',
                textDecoration: 'underline',
              }}
            >
              利用規約
            </a>
            と
            <a
              href="#"
              style={{
                color: '#6B7280',
                textDecoration: 'underline',
              }}
            >
              プライバシーポリシー
            </a>
            に同意したものとみなされます
          </p>
        </div>
      </Box>
    </Box>
  );
};

export default LoginPage;
