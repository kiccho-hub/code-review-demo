'use client';

import { Box, Button, styled, Typography } from '@mui/material';
import Link from 'next/link';
import { useEffect } from 'react';
import { ROUTES } from '@/lib/constants';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * エラーバウンダリーコンポーネント
 * クライアントサイドエラーをキャッチして適切なUIを表示
 */
// biome-ignore lint/suspicious/noShadowRestrictedNames: Next.js error.tsx convention
const Error = ({ error, reset }: ErrorProps) => {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_NODE_ENV === 'development') {
      console.error('🔥 [Error Boundary] Error caught:', error);
    }
  }, [error]);

  return (
    <ErrorContainer>
      <ErrorContent>
        <ErrorIconWrapper>
          <ErrorIconCircle>
            <ErrorIconText>!</ErrorIconText>
          </ErrorIconCircle>
        </ErrorIconWrapper>

        <ErrorTitle>問題が発生しました</ErrorTitle>
        <ErrorDescription>
          申し訳ございません。予期しないエラーが発生しました。
          <br />
          ページを再読み込みするか、ホームに戻ってお試しください。
        </ErrorDescription>

        {process.env.NEXT_PUBLIC_NODE_ENV === 'development' &&
          error.message && (
            <ErrorDetails>
              <ErrorDetailsTitle>エラー詳細（開発環境のみ）</ErrorDetailsTitle>
              <ErrorDetailsContent>{error.message}</ErrorDetailsContent>
            </ErrorDetails>
          )}

        <ButtonGroup>
          <RetryButton variant="contained" onClick={reset}>
            再読み込み
          </RetryButton>
          <Link href={ROUTES.NEW} passHref legacyBehavior>
            <HomeButton variant="outlined">ホームに戻る</HomeButton>
          </Link>
        </ButtonGroup>
      </ErrorContent>
    </ErrorContainer>
  );
};

export default Error;

// Styled Components

const ErrorContainer = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  backgroundColor: '#F8FAFC',
  padding: '24px',
});

const ErrorContent = styled(Box)({
  textAlign: 'center',
  maxWidth: '500px',
  width: '100%',
});

const ErrorIconWrapper = styled(Box)({
  display: 'flex',
  justifyContent: 'center',
  marginBottom: '32px',
});

const ErrorIconCircle = styled(Box)(({ theme }) => ({
  width: '80px',
  height: '80px',
  borderRadius: '50%',
  background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxShadow: '0 8px 24px rgba(239, 68, 68, 0.25)',

  [theme.breakpoints.down('sm')]: {
    width: '64px',
    height: '64px',
  },
}));

const ErrorIconText = styled('span')(({ theme }) => ({
  fontSize: '48px',
  fontWeight: 700,
  color: 'white',
  lineHeight: 1,

  [theme.breakpoints.down('sm')]: {
    fontSize: '36px',
  },
}));

const ErrorTitle = styled(Typography)(({ theme }) => ({
  fontSize: '28px',
  fontWeight: 700,
  color: '#0F172A',
  marginBottom: theme.spacing(2),

  [theme.breakpoints.down('sm')]: {
    fontSize: '24px',
  },
}));

const ErrorDescription = styled(Typography)(({ theme }) => ({
  fontSize: '16px',
  color: '#64748B',
  lineHeight: 1.7,
  marginBottom: theme.spacing(4),
}));

const ErrorDetails = styled(Box)(({ theme }) => ({
  backgroundColor: '#FEF2F2',
  border: '1px solid #FEE2E2',
  borderRadius: theme.spacing(1),
  padding: theme.spacing(2),
  marginBottom: theme.spacing(4),
  textAlign: 'left',
}));

const ErrorDetailsTitle = styled(Typography)({
  fontSize: '12px',
  fontWeight: 600,
  color: '#DC2626',
  marginBottom: '8px',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
});

const ErrorDetailsContent = styled('code')({
  fontSize: '13px',
  color: '#991B1B',
  display: 'block',
  wordBreak: 'break-word',
  lineHeight: 1.6,
  fontFamily: 'monospace',
});

const ButtonGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
  justifyContent: 'center',
  flexWrap: 'wrap',
}));

const RetryButton = styled(Button)(({ theme }) => ({
  minWidth: '140px',
  textTransform: 'none',
  fontSize: '16px',
  fontWeight: 500,
  padding: '12px 24px',
  borderRadius: theme.spacing(1),
  boxShadow: '0 2px 8px rgba(59, 130, 246, 0.25)',

  '&:hover': {
    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
  },
}));

const HomeButton = styled(Button)(({ theme }) => ({
  minWidth: '140px',
  textTransform: 'none',
  fontSize: '16px',
  fontWeight: 500,
  padding: '12px 24px',
  borderRadius: theme.spacing(1),
}));
