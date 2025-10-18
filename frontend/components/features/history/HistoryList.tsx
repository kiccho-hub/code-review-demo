'use client';

import { styled } from '@mui/material';
import type { ChatSessionResponse } from '@/lib/api/sessions';
import HistoryItem from './HistoryItem';

interface HistoryListProps {
  sessions: ChatSessionResponse[];
  onDelete: (sessionId: string) => void;
}

const HistoryList = ({ sessions, onDelete }: HistoryListProps) => {
  return (
    <HistoryListContainer data-testid="history-list">
      {sessions.map((session) => (
        <HistoryItem key={session.id} session={session} onDelete={onDelete} />
      ))}
    </HistoryListContainer>
  );
};

export default HistoryList;

// Styled Components

const HistoryListContainer = styled('ul')(({ theme }) => ({
  listStyle: 'none',
  backgroundColor: 'white',
  borderRadius: '16px', // radius-xl (theme.shape.borderRadius * 4)
  boxShadow: theme.shadows[1],
  overflow: 'hidden',
  padding: 0,
  margin: 0,
}));
