'use client';

import { Box, Button, styled, Typography } from '@mui/material';
import Link from 'next/link';
import { ROUTES } from '@/lib/constants';

/**
 * 404 Not Foundページ
 * データが見つからない、または存在しないページへのアクセス時に表示
 */
const NotFound = () => {
  return (
    <NotFoundContainer>
      <NotFoundContent>
        <ErrorCode>404</ErrorCode>
        <ErrorTitle>ページが見つかりません</ErrorTitle>
        <ErrorDescription>
          お探しのページは存在しないか、移動または削除された可能性があります。
        </ErrorDescription>

        <IllustrationContainer>
          <svg
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ width: '200px', height: '200px' }}
          >
            {/* 背景の円 */}
            <circle cx="100" cy="100" r="80" fill="#F0F9FF" />
            {/* 虫眼鏡 */}
            <circle
              cx="85"
              cy="85"
              r="35"
              stroke="#3B82F6"
              strokeWidth="4"
              fill="none"
            />
            <line
              x1="110"
              y1="110"
              x2="135"
              y2="135"
              stroke="#3B82F6"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* はてなマーク */}
            <text
              x="85"
              y="95"
              fontSize="32"
              fill="#3B82F6"
              fontWeight="bold"
              textAnchor="middle"
            >
              ?
            </text>
          </svg>
        </IllustrationContainer>

        <SuggestionBox>
          <SuggestionTitle>こちらをお試しください</SuggestionTitle>
          <SuggestionList>
            <li>URLが正しいか確認してください</li>
            <li>ホームページから目的のページを探してください</li>
            <li>ブラウザの戻るボタンで前のページに戻ってください</li>
          </SuggestionList>
        </SuggestionBox>

        <ButtonGroup>
          <Link href={ROUTES.NEW} passHref legacyBehavior>
            <HomeButton variant="contained">ホームに戻る</HomeButton>
          </Link>
          <Link href={ROUTES.HISTORY} passHref legacyBehavior>
            <HistoryButton variant="outlined">履歴を見る</HistoryButton>
          </Link>
        </ButtonGroup>
      </NotFoundContent>
    </NotFoundContainer>
  );
};

export default NotFound;

// Styled Components

const NotFoundContainer = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  backgroundColor: '#F8FAFC',
  padding: '24px',
});

const NotFoundContent = styled(Box)({
  textAlign: 'center',
  maxWidth: '600px',
  width: '100%',
});

const ErrorCode = styled(Typography)(({ theme }) => ({
  fontSize: '120px',
  fontWeight: 800,
  color: '#3B82F6',
  lineHeight: 1,
  marginBottom: theme.spacing(2),
  textShadow: '0 4px 12px rgba(59, 130, 246, 0.2)',

  [theme.breakpoints.down('sm')]: {
    fontSize: '80px',
  },
}));

const ErrorTitle = styled(Typography)(({ theme }) => ({
  fontSize: '32px',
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
  lineHeight: 1.6,
  marginBottom: theme.spacing(4),
}));

const IllustrationContainer = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
  display: 'flex',
  justifyContent: 'center',
}));

const SuggestionBox = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  padding: theme.spacing(3),
  borderRadius:
    typeof theme.shape.borderRadius === 'number'
      ? theme.shape.borderRadius * 2
      : theme.shape.borderRadius,
  border: '1px solid #E2E8F0',
  marginBottom: theme.spacing(4),
  textAlign: 'left',
}));

const SuggestionTitle = styled(Typography)(({ theme }) => ({
  fontSize: '18px',
  fontWeight: 600,
  color: '#0F172A',
  marginBottom: theme.spacing(2),
}));

const SuggestionList = styled('ul')(({ theme }) => ({
  margin: 0,
  paddingLeft: theme.spacing(3),
  color: '#64748B',
  fontSize: '14px',
  lineHeight: 2,

  '& li': {
    marginBottom: theme.spacing(0.5),
  },
}));

const ButtonGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
  justifyContent: 'center',
  flexWrap: 'wrap',
}));

const HomeButton = styled(Button)({
  minWidth: '140px',
  textTransform: 'none',
  fontSize: '16px',
  padding: '12px 24px',
});

const HistoryButton = styled(Button)({
  minWidth: '140px',
  textTransform: 'none',
  fontSize: '16px',
  padding: '12px 24px',
});
