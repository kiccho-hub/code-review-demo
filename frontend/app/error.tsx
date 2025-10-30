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
const Error = ({ error, reset }: ErrorProps) => {
  useEffect(() => {
    // エラーログを出力（開発環境のみ）
    if (process.env.NODE_ENV === 'development') {
      console.error('🔥 [Error Boundary] Error caught:', error);
    }
  }, [error]);

  return (
    <ErrorContainer>
      <ErrorContent>
        <ErrorIcon>⚠️</ErrorIcon>
        <Typography variant="h4" gutterBottom>
          エラーが発生しました
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          申し訳ございません。予期しないエラーが発生しました。
        </Typography>

        {/* 開発環境でのみエラー詳細を表示 */}
        {process.env.NODE_ENV === 'development' && (
          <ErrorDetails>
            <Typography variant="caption" color="error">
              {error.message}
            </Typography>
            {error.digest && (
              <Typography variant="caption" color="text.secondary">
                Error ID: {error.digest}
              </Typography>
            )}
          </ErrorDetails>
        )}

        <ButtonGroup>
          <RetryButton variant="contained" onClick={reset}>
            再試行
          </RetryButton>
          <Link href={ROUTES.NEW} passHref legacyBehavior>
            <HomeButton>ホームに戻る</HomeButton>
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
  maxWidth: '600px',
});

const ErrorIcon = styled('div')({
  fontSize: '64px',
  marginBottom: '24px',
});

const ErrorDetails = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.grey[100],
  padding: theme.spacing(2),
  borderRadius: theme.shape.borderRadius,
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(3),
  textAlign: 'left',
  '& > *': {
    display: 'block',
    marginBottom: theme.spacing(0.5),
  },
}));

const ButtonGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
  justifyContent: 'center',
  flexWrap: 'wrap',
}));

const RetryButton = styled(Button)({
  minWidth: '120px',
});

const HomeButton = styled(Button)({
  minWidth: '120px',
});
