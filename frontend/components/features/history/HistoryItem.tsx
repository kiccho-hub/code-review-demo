'use client';

import { Box, styled } from '@mui/material';
import Link from 'next/link';
import { useState } from 'react';
import type { ChatSessionResponse } from '@/lib/api/sessions';

interface HistoryItemProps {
  session: ChatSessionResponse;
  onDelete: (sessionId: string) => void;
}

const HistoryItem = ({ session, onDelete }: HistoryItemProps) => {
  const [showActions, setShowActions] = useState(false);

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('このレビュー履歴を削除しますか？')) {
      onDelete(session.id);
    }
  };

  // 日時フォーマット
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <HistoryItemContainer
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      data-testid="history-item"
    >
      <HistoryItemLink href={`/history/${session.id}`}>
        <HistoryItemContent>
          <HistoryItemTitle>{session.title}</HistoryItemTitle>
          <HistoryItemDate>{formatDate(session.created_at)}</HistoryItemDate>
        </HistoryItemContent>
      </HistoryItemLink>
      <HistoryItemActions showActions={showActions}>
        <IconButtonLink
          href={`/history/${session.id}`}
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <EyeIcon />
          <Tooltip>詳細を見る</Tooltip>
        </IconButtonLink>
        <IconButtonElement type="button" onClick={handleDelete} danger>
          <TrashIcon />
          <Tooltip>削除</Tooltip>
        </IconButtonElement>
      </HistoryItemActions>
    </HistoryItemContainer>
  );
};

export default HistoryItem;

// EyeアイコンSVG
const EyeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
    <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
    <path
      fillRule="evenodd"
      d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
      clipRule="evenodd"
    />
  </svg>
);

// TrashアイコンSVG
const TrashIcon = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
    <path
      fillRule="evenodd"
      d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
      clipRule="evenodd"
    />
  </svg>
);

// Styled Components

const HistoryItemContainer = styled('li')(({ theme }) => ({
  padding: theme.spacing(2, 2.5),
  borderBottom: `1px solid ${theme.palette.grey[100]}`,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  border: '1px solid transparent',

  '&:last-child': {
    borderBottom: 'none',
  },

  '&:hover': {
    backgroundColor: theme.palette.primary.light,
    borderColor: theme.palette.primary.main,
  },
}));

const HistoryItemLink = styled(Link)({
  flex: 1,
  textDecoration: 'none',
  color: 'inherit',
  display: 'block',
});

const HistoryItemContent = styled('div')({
  flex: 1,
  minWidth: 0,
});

const HistoryItemTitle = styled('div')(({ theme }) => ({
  fontSize: '1rem',
  fontWeight: 500,
  color: theme.palette.text.primary,
  marginBottom: theme.spacing(0.5),
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const HistoryItemDate = styled('div')(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.text.secondary,
}));

const HistoryItemActions = styled('div')<{ showActions: boolean }>(
  ({ theme, showActions }) => ({
    display: 'flex',
    gap: theme.spacing(1),
    opacity: showActions ? 1 : 0,
    transition: 'opacity 0.2s ease',

    [theme.breakpoints.down('sm')]: {
      opacity: 1, // モバイルでは常に表示
    },
  })
);

const iconButtonBaseStyles = (theme: any) => ({
  position: 'relative' as const,
  width: '32px',
  height: '32px',
  border: `1px solid ${theme.palette.grey[300]}`,
  backgroundColor: 'white',
  borderRadius: theme.shape.borderRadius,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  color: theme.palette.text.secondary,
  textDecoration: 'none',
});

const IconButtonLink = styled(Link)(({ theme }) => ({
  ...iconButtonBaseStyles(theme),

  '&:hover': {
    backgroundColor: theme.palette.grey[50],
    borderColor: theme.palette.primary.main,
    color: theme.palette.primary.main,

    '& > span': {
      opacity: 1,
      visibility: 'visible',
    },
  },
}));

const IconButtonElement = styled('button', {
  shouldForwardProp: (prop) => prop !== 'danger',
})<{ danger?: boolean }>(({ theme, danger }) => ({
  ...iconButtonBaseStyles(theme),

  '&:hover': {
    backgroundColor: theme.palette.grey[50],
    borderColor: danger ? theme.palette.error.main : theme.palette.primary.main,
    color: danger ? theme.palette.error.main : theme.palette.primary.main,

    '& > span': {
      opacity: 1,
      visibility: 'visible',
    },
  },
}));

const Tooltip = styled('span')(({ theme }) => ({
  position: 'absolute',
  bottom: 'calc(100% + 8px)',
  left: '50%',
  transform: 'translateX(-50%)',
  padding: theme.spacing(1, 1.5),
  backgroundColor: theme.palette.grey[900],
  color: 'white',
  fontSize: '0.75rem',
  borderRadius: '4px',
  whiteSpace: 'nowrap',
  opacity: 0,
  visibility: 'hidden',
  transition: 'all 0.2s ease',
  pointerEvents: 'none',
  zIndex: 1000,

  '&::after': {
    content: '""',
    position: 'absolute',
    top: '100%',
    left: '50%',
    transform: 'translateX(-50%)',
    border: '4px solid transparent',
    borderTopColor: theme.palette.grey[900],
  },
}));
