'use client';

import { Box, styled } from '@mui/material';
import TinySwallowDownloader from './TinySwallowDownloader';

interface EmptyStateProps {
  showDownloader?: boolean;
  onDownloadComplete?: () => void;
}

// 空状態表示コンポーネント
const EmptyState = ({
  showDownloader = false,
  onDownloadComplete,
}: EmptyStateProps) => {
  return (
    <EmptyStateContainer>
      {showDownloader ? (
        <TinySwallowDownloader
          onDownloadComplete={onDownloadComplete || (() => {})}
        />
      ) : (
        <>
          <EmptyIcon>💬</EmptyIcon>
          <EmptyTitle>コードレビューを始めましょう</EmptyTitle>
          <EmptyDescription>
            モデルとレビュースタイルを選択して、コードを入力してください。
          </EmptyDescription>
        </>
      )}
    </EmptyStateContainer>
  );
};

export default EmptyState;

// Styled Components

const EmptyStateContainer = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  padding: theme.spacing(4),
}));

const EmptyIcon = styled('div')({
  fontSize: '64px',
  marginBottom: '16px',
});

const EmptyTitle = styled('h2')(({ theme }) => ({
  ...theme.typography.h3, // theme.typographyを使用（30px）
  fontWeight: 700,
  color: theme.palette.text.primary,
  marginBottom: '8px',
}));

const EmptyDescription = styled('p')(({ theme }) => ({
  ...theme.typography.body1, // theme.typographyを使用（16px）
  color: theme.palette.text.secondary,
  lineHeight: 1.6,
  maxWidth: '500px',
}));
