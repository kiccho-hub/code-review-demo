'use client';

import { Box, styled } from '@mui/material';
import Image from 'next/image';
import type { Session } from 'next-auth';
import { useState } from 'react';
import { MODEL_NAMES } from '@/lib/constants';
import type { Message } from '@/types/message';
import ChatEmptyState from './ChatEmptyState';
import ReviewResult from './ReviewResult';

interface ChatMessagesProps {
  messages: Message[];
  session: Session | null;
  isGenerating: boolean;
  onCopy: () => void;
  streamingContent: string;
  selectedModel: string;
}

/**
 * チャットメッセージ表示コンポーネント
 */
const ChatMessages = ({
  messages,
  session,
  isGenerating,
  onCopy,
  streamingContent,
  selectedModel,
}: ChatMessagesProps) => {
  // 画像読み込みエラー状態管理（メッセージIDごと）
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const displayMessages = messages.filter((msg) => msg.role !== 'system');

  // メッセージが空で生成中でもない場合はEmptyStateを表示
  if (displayMessages.length === 0 && !isGenerating) {
    return <ChatEmptyState />;
  }

  // 画像エラーハンドラ
  const handleImageError = (messageId: string) => {
    setImageErrors((prev) => ({ ...prev, [messageId]: true }));
  };

  const handleImageLoad = (messageId: string) => {
    setImageErrors((prev) => ({ ...prev, [messageId]: false }));
  };

  // イニシャル取得
  const getInitials = (): string => {
    if (session?.user?.name) {
      const words = session.user.name.trim().split(/\s+/);
      if (words.length === 1) {
        return words[0].charAt(0).toUpperCase();
      }
      return (
        words[0].charAt(0) + words[words.length - 1].charAt(0)
      ).toUpperCase();
    }
    return 'U';
  };

  return (
    <>
      {/* 確定済みメッセージを表示 */}
      {displayMessages.map((message) =>
        message.role === 'user' ? (
          <UserMessage key={message.id}>
            <UserAvatarRow>
              <MessageTimestamp>{message.timestamp}</MessageTimestamp>
              <UserAvatar>
                {session?.user?.image && !imageErrors[message.id] ? (
                  <Image
                    src={session.user.image}
                    alt="User avatar"
                    width={36}
                    height={36}
                    style={{ borderRadius: '50%', objectFit: 'cover' }}
                    onError={() => handleImageError(message.id)}
                    onLoad={() => handleImageLoad(message.id)}
                  />
                ) : (
                  getInitials()
                )}
              </UserAvatar>
            </UserAvatarRow>
            <UserMessageBubble>
              <pre>{message.content}</pre>
            </UserMessageBubble>
          </UserMessage>
        ) : (
          <ReviewResult
            key={message.id}
            content={message.content}
            modelName={message.modelName || MODEL_NAMES.TINYSWALLOW}
            timestamp={message.timestamp || ''}
            onCopy={onCopy}
            isGenerating={false}
          />
        )
      )}

      {/* ストリーミング中の仮メッセージを表示（空の場合は「回答を検討中」） */}
      {isGenerating && (
        <ReviewResult
          key="streaming-message"
          content={streamingContent || ''} // 空の場合ReviewResultで「回答を検討中」表示
          modelName={selectedModel}
          timestamp={new Date().toLocaleTimeString('ja-JP', {
            hour: '2-digit',
            minute: '2-digit',
          })}
          onCopy={onCopy}
          isGenerating={true}
        />
      )}
    </>
  );
};

export default ChatMessages;

const UserMessage = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  maxWidth: '75%',
  alignSelf: 'flex-end',
  alignItems: 'flex-end',
  animation: 'fadeIn 0.3s ease-in-out',

  '@keyframes fadeIn': {
    from: {
      opacity: 0,
      transform: 'translateY(10px)',
    },
    to: {
      opacity: 1,
      transform: 'translateY(0)',
    },
  },

  [theme.breakpoints.down('sm')]: {
    maxWidth: '100%',
  },
}));

const UserAvatarRow = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  justifyContent: 'flex-end',
});

const UserAvatar = styled(Box)(({ theme }) => ({
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  backgroundColor: '#3B82F6',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  ...theme.typography.body2,
  fontWeight: 600,
  color: 'white',
  flexShrink: 0,
  overflow: 'hidden',
}));

// UserImage コンポーネントは削除（next/imageのImageコンポーネントを直接使用）

const MessageTimestamp = styled('span')(({ theme }) => ({
  ...theme.typography.caption,
  color: theme.palette.grey[500],
  whiteSpace: 'nowrap',
}));

const UserMessageBubble = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2, 2.5),
  borderRadius: '16px',
  ...theme.typography.body1,
  backgroundColor: 'white',
  color: theme.palette.text.primary,
  border: `1px solid ${theme.palette.grey[300]}`,
  maxWidth: '100%',
  width: '100%',

  wordWrap: 'break-word',
  wordBreak: 'break-word',
  overflowWrap: 'break-word',

  '& pre': {
    backgroundColor: '#1E1E1E',
    color: '#D4D4D4',
    padding: theme.spacing(1.5),
    borderRadius: '8px',
    overflowX: 'auto',
    margin: theme.spacing(1.5, 0),
    fontFamily: 'monospace',
    ...theme.typography.body2,
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
  },
}));
