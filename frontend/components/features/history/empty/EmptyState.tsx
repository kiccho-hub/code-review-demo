'use client';

import { Box, styled } from '@mui/material';
import Link from 'next/link';
import { ROUTES } from '@/lib/constants';

const EmptyState = () => {
  return (
    <EmptyStateContainer data-testid="empty-state">
      <EmptyStateIcon>📝</EmptyStateIcon>
      <EmptyStateTitle>レビュー履歴がありません</EmptyStateTitle>
      <EmptyStateDescription>
        新しいコードレビューを作成して、AIによるフィードバックを受けましょう。
      </EmptyStateDescription>
      <NewReviewButton href={ROUTES.NEW}>
        <PlusIcon />
        新規レビューを作成
      </NewReviewButton>
    </EmptyStateContainer>
  );
};

export default EmptyState;

// PlusアイコンSVG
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

// Styled Components

const EmptyStateContainer = styled(Box)(({ theme }) => ({
  textAlign: 'center',
  padding: theme.spacing(16, 6),
  backgroundColor: 'white',
  borderRadius: '16px', // radius-xl (theme.shape.borderRadius * 4)
  boxShadow: theme.shadows[1],
}));

const EmptyStateIcon = styled('div')(({ theme }) => ({
  fontSize: '80px', // 絵文字専用の大きなサイズ（themeに該当なし）
  marginBottom: theme.spacing(4),
  opacity: 0.5,
}));

const EmptyStateTitle = styled('h2')(({ theme }) => ({
  ...theme.typography.h3, // theme.typographyを使用（30px、fontWeight: 700）
  color: theme.palette.text.primary,
  marginBottom: theme.spacing(2),
}));

const EmptyStateDescription = styled('p')(({ theme }) => ({
  ...theme.typography.body1, // theme.typographyを使用（16px、lineHeight: 1.5）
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
  ...theme.typography.body1, // theme.typographyを使用（16px）
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'background-color 0.2s ease',
  textDecoration: 'none',

  '&:hover': {
    backgroundColor: theme.palette.primary.dark,
  },
}));
