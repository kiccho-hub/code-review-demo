'use client';

import { Box, styled } from '@mui/material';
import Link from 'next/link';
import { ROUTES } from '@/lib/constants';

interface EmptyStateProps {
  variant?: 'no-sessions' | 'no-results';
}

/**
 * 履歴空状態表示コンポーネント
 * - no-sessions: セッションが全くない場合
 * - no-results: フィルタリング結果がヒットしない場合
 */
const EmptyState = ({ variant = 'no-sessions' }: EmptyStateProps) => {
  const isNoSessions = variant === 'no-sessions';

  return (
    <EmptyStateContainer data-testid="empty-state">
      <EmptyStateIcon>{isNoSessions ? '📝' : '🔍'}</EmptyStateIcon>
      <EmptyStateTitle>
        {isNoSessions
          ? 'レビュー履歴がありません'
          : '検索結果が見つかりませんでした'}
      </EmptyStateTitle>
      <EmptyStateDescription>
        {isNoSessions
          ? '新しいコードレビューを作成して、AIによるフィードバックを受けましょう。'
          : '検索条件を変更するか、新しいレビューを作成してください。'}
      </EmptyStateDescription>
      <NewReviewButton href={ROUTES.NEW}>
        <PlusIcon />
        新規レビューを作成
      </NewReviewButton>
    </EmptyStateContainer>
  );
};

export default EmptyState;

const PlusIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
    <path
      d="M10 5v10M5 10h10"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const EmptyStateContainer = styled(Box)(({ theme }) => ({
  textAlign: 'center',
  padding: theme.spacing(16, 6),
  backgroundColor: 'white',
  borderRadius: '16px',
  boxShadow: theme.shadows[1],
}));

const EmptyStateIcon = styled('div')(({ theme }) => ({
  fontSize: '80px',
  marginBottom: theme.spacing(4),
  opacity: 0.5,
}));

const EmptyStateTitle = styled('h2')(({ theme }) => ({
  ...theme.typography.h3,
  color: theme.palette.text.primary,
  marginBottom: theme.spacing(2),
}));

const EmptyStateDescription = styled('p')(({ theme }) => ({
  ...theme.typography.body1,
  color: theme.palette.text.secondary,
  marginBottom: theme.spacing(6),
}));

const NewReviewButton = styled(Link)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(1.5, 4),
  backgroundColor: theme.palette.primary.main,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  ...theme.typography.body1,
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'background-color 0.2s ease',
  textDecoration: 'none',

  '&:hover': {
    backgroundColor: theme.palette.primary.dark,
  },
}));
