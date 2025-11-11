'use client';

import { Box, styled } from '@mui/material';
import { TinySwallowDownloader } from '../downloader';

interface EmptyStateProps {
  showDownloader?: boolean;
  onDownloadComplete?: () => void;
}

/**
 * 空状態表示コンポーネント
 */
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
          {/* モバイル専用: コード入力推奨メッセージ */}
          <MobileHighlightMessage>
            📱
            モバイルでは上部の「レビューを確認」ボタンからレビュー結果を確認できます
          </MobileHighlightMessage>
        </>
      )}
    </EmptyStateContainer>
  );
};

export default EmptyState;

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
  ...theme.typography.h3,
  fontWeight: 700,
  color: theme.palette.text.primary,
  marginBottom: '8px',
}));

const EmptyDescription = styled('p')(({ theme }) => ({
  ...theme.typography.body1,
  color: theme.palette.text.secondary,
  lineHeight: 1.6,
  maxWidth: '500px',
}));

const MobileHighlightMessage = styled(Box)(({ theme }) => ({
  display: 'none', // デスクトップ: 非表示

  // モバイル: 表示＋ハイライト
  [theme.breakpoints.down('md')]: {
    display: 'block',
    marginTop: theme.spacing(3),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.primary[50], // 薄い青色背景
    color: theme.palette.primary.dark,
    borderLeft: `4px solid ${theme.palette.primary.main}`,
    borderRadius: '8px',
    ...theme.typography.body2,
    fontWeight: 600,
    maxWidth: '500px',
  },
}));
