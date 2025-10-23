'use client';

import { MODEL_NAMES } from '@/lib/constants';
import type { Message } from '@/types/message';
import { Box, styled } from '@mui/material';
import type { Session } from 'next-auth';
import ReviewResult from './ReviewResult';

// ChatMessagesのProps
interface ChatMessagesProps {
  messages: Message[];
  session: Session | null;
  isGenerating: boolean;
  reviewStyle: 'review' | 'explain';
  onCopy: () => void;
  streamingContent: string; // ストリーミング中のコンテンツ
  selectedModel: string; // モデル名
}

// ChatMessagesコンポーネント
const ChatMessages = ({
  messages,
  session,
  isGenerating,
  reviewStyle,
  onCopy,
  streamingContent,
  selectedModel,
}: ChatMessagesProps) => {
  // システムプロンプトは表示しない
  const displayMessages = messages.filter((msg) => msg.role !== 'system');

  return (
    <>
      {/* 確定済みメッセージを表示 */}
      {displayMessages.map((message) =>
        message.role === 'user' ? (
          <UserMessage key={message.id}>
            <UserAvatarRow>
              <MessageTimestamp>{message.timestamp}</MessageTimestamp>
              <UserAvatar>
                {session?.user?.image ? (
                  <UserImage src={session.user.image} alt="User avatar" />
                ) : session?.user?.name ? (
                  session.user.name.substring(0, 2).toUpperCase()
                ) : (
                  'U' // ゲストユーザー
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
            reviewStyle={reviewStyle}
            onCopy={onCopy}
            isGenerating={false} // 確定済みメッセージは生成中ではない
          />
        )
      )}

      {/* ストリーミング中の仮メッセージを表示 */}
      {isGenerating && streamingContent && (
        <ReviewResult
          key="streaming-message"
          content={streamingContent}
          modelName={selectedModel}
          timestamp={new Date().toLocaleTimeString('ja-JP', {
            hour: '2-digit',
            minute: '2-digit',
          })}
          reviewStyle={reviewStyle}
          onCopy={onCopy}
          isGenerating={true} // ストリーミング中
        />
      )}
    </>
  );
};

export default ChatMessages;

// Styled Components

const UserMessage = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column', // デスクトップ・モバイル共通: 縦並び（アイコン行 → メッセージ）
  gap: '8px',
  maxWidth: '75%',
  alignSelf: 'flex-end', // 右寄せ
  alignItems: 'flex-end', // 子要素も右寄せ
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

// アイコンと投稿時間の横並び行（右寄せ）
const UserAvatarRow = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  justifyContent: 'flex-end', // 右寄せ
});

const UserAvatar = styled(Box)(({ theme }) => ({
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  backgroundColor: '#3B82F6',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  ...theme.typography.body2, // theme.typographyを使用（14px）
  fontWeight: 600,
  color: 'white',
  flexShrink: 0,
  overflow: 'hidden', // 画像がはみ出さないように
}));

const UserImage = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

const MessageTimestamp = styled('span')(({ theme }) => ({
  ...theme.typography.caption, // theme.typographyを使用（12px）
  color: theme.palette.grey[500],
  whiteSpace: 'nowrap',
}));

const UserMessageBubble = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2, 2.5),
  borderRadius: '16px',
  ...theme.typography.body1, // theme.typographyを使用（16px、lineHeight: 1.5）
  backgroundColor: 'white',
  color: theme.palette.text.primary,
  border: `1px solid ${theme.palette.grey[300]}`,
  maxWidth: '100%',
  width: '100%', // 親要素の幅に合わせる

  // テキストの折り返し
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
    ...theme.typography.body2, // theme.typographyを使用（14px）
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
  },
}));
