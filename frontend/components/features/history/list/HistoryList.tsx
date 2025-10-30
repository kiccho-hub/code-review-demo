'use client';

import { styled } from '@mui/material';
import type { ChatSessionResponse } from '@/lib/api/sessions';
import HistoryItem from './HistoryItem';

interface HistoryListProps {
  sessions: ChatSessionResponse[];
  onDelete: (sessionId: string) => void;
  isOnline?: boolean; // Phase 13: オフライン時の削除ボタン無効化
}

/**
 * 履歴リストコンポーネント
 * Phase 13: オフライン時は削除ボタンを無効化
 */
const HistoryList = ({
  sessions,
  onDelete,
  isOnline = true,
}: HistoryListProps) => {
  return (
    <HistoryListContainer data-testid="history-list">
      {sessions.map((session) => (
        <HistoryItem
          key={session.id}
          session={session}
          onDelete={onDelete}
          isOnline={isOnline}
        />
      ))}
    </HistoryListContainer>
  );
};

export default HistoryList;

const HistoryListContainer = styled('ul')(({ theme }) => ({
  listStyle: 'none',
  backgroundColor: 'white',
  borderRadius: '16px',
  boxShadow: theme.shadows[1],
  overflow: 'hidden',
  padding: 0,
  margin: 0,
}));
