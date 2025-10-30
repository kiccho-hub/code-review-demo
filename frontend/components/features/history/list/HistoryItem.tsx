'use client';

import { styled } from '@mui/material';
import Link from 'next/link';
import type { ChatSessionResponse } from '@/lib/api/sessions';
import { ROUTES } from '@/lib/constants';

interface HistoryItemProps {
  session: ChatSessionResponse;
  onDelete: (sessionId: string) => void;
  isOnline?: boolean; // Phase 13: オフライン時の削除ボタン無効化
}

/**
 * 履歴アイテムコンポーネント
 * Phase 13: オフライン時は削除ボタンを無効化
 */
const HistoryItem = ({
  session,
  onDelete,
  isOnline = true,
}: HistoryItemProps) => {
  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDelete(session.id);
  };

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
    <HistoryItemContainer data-testid="history-item">
      <HistoryItemLink href={ROUTES.HISTORY_DETAIL(session.id)}>
        <HistoryItemContent>
          <HistoryItemTitle>{session.title}</HistoryItemTitle>
          <HistoryItemDate>{formatDate(session.created_at)}</HistoryItemDate>
        </HistoryItemContent>
      </HistoryItemLink>
      <HistoryItemActions>
        <IconButtonElement
          type="button"
          onClick={handleDelete}
          danger
          disabled={!isOnline}
          title={!isOnline ? 'オフライン時は削除できません' : undefined}
        >
          <TrashIcon />
        </IconButtonElement>
      </HistoryItemActions>
    </HistoryItemContainer>
  );
};

export default HistoryItem;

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
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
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
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
}));

const HistoryItemLink = styled(Link)({
  flex: 1,
  minWidth: 0, // 重要: flex itemの幅を制限してellipsisを有効化
  textDecoration: 'none',
  color: 'inherit',
  display: 'block',
});

const HistoryItemContent = styled('div')({
  flex: 1,
  minWidth: 0,
});

const HistoryItemTitle = styled('div')(({ theme }) => ({
  ...theme.typography.body1, // theme.typographyを使用（16px）
  fontWeight: 500,
  color: theme.palette.text.primary,
  marginBottom: theme.spacing(0.5),
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const HistoryItemDate = styled('div')(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.text.secondary,
}));

const HistoryItemActions = styled('div')(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(1),
  marginLeft: theme.spacing(2), // タイトルとの間隔を確保
  flexShrink: 0, // 削除ボタンが縮まないように固定
}));

const IconButtonElement = styled('button', {
  shouldForwardProp: (prop) => prop !== 'danger',
})<{ danger?: boolean }>(({ theme, danger }) => ({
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

  '&:hover': {
    backgroundColor: theme.palette.grey[50],
    borderColor: danger ? theme.palette.error.main : theme.palette.primary.main,
    color: danger ? theme.palette.error.main : theme.palette.primary.main,
  },

  '&:disabled': {
    opacity: 0.4,
    cursor: 'not-allowed',
    backgroundColor: theme.palette.grey[100],

    '&:hover': {
      backgroundColor: theme.palette.grey[100],
      borderColor: theme.palette.grey[300],
      color: theme.palette.text.secondary,
    },
  },
}));
