'use client';

import { Box, styled } from '@mui/material';
import type { Session } from 'next-auth';
import { MODEL_NAMES } from '@/lib/constants';
import ReviewResult from './ReviewResult';

// メッセージの型定義
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelName?: string;
}

// ChatMessagesのProps
interface ChatMessagesProps {
  messages: Message[];
  session: Session | null;
  isGenerating: boolean;
  onCopy: () => void;
}

// ChatMessagesコンポーネント
const ChatMessages = ({
  messages,
  session,
  isGenerating,
  onCopy,
}: ChatMessagesProps) => {
  // 各AIメッセージに対応するユーザーコードを取得する関数
  const getOriginalCodeForMessage = (index: number): string | undefined => {
    // AIメッセージの直前のユーザーメッセージを探す
    for (let i = index - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        const userContent = messages[i].content;

        // マークダウンのコードブロックを探す（```で囲まれた部分）
        const codeBlockMatch = userContent.match(/```[\w]*\n([\s\S]*?)\n```/);
        if (codeBlockMatch) {
          console.log('[ChatMessages] Extracted code from markdown block');
          return codeBlockMatch[1]; // コードブロック内のコードのみ
        }

        // コードブロックがない場合は全体を返す（入力フォームから直接送信された場合）
        console.log('[ChatMessages] Using entire user message as code');
        return userContent;
      }
    }
    return undefined;
  };

  return (
    <>
      {messages.map((message, index) =>
        message.role === 'user' ? (
          <UserMessage key={message.id}>
            <UserAvatarRow>
              <MessageTimestamp>{message.timestamp}</MessageTimestamp>
              <UserAvatar>
                {session?.user?.image ? (
                  <UserImage src={session.user.image} alt="User avatar" />
                ) : (
                  session?.user?.name?.substring(0, 2).toUpperCase() || 'YK'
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
            timestamp={message.timestamp}
            originalCode={getOriginalCodeForMessage(index)}
            onCopy={onCopy}
          />
        )
      )}

      {/* 生成中インジケーター */}
      {isGenerating && (
        <StreamingMessage>
          <StreamingAvatar>
            <SparklesIcon />
          </StreamingAvatar>
          <StreamingIndicator>
            <StreamingDots>
              <StreamingDot />
              <StreamingDot />
              <StreamingDot />
            </StreamingDots>
            <StreamingText>生成中...</StreamingText>
          </StreamingIndicator>
        </StreamingMessage>
      )}
    </>
  );
};

export default ChatMessages;

// SparklesアイコンSVG
const SparklesIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 22.5l-.394-1.933a2.25 2.25 0 00-1.423-1.423L12.75 18.75l1.933-.394a2.25 2.25 0 001.423-1.423l.394-1.933.394 1.933a2.25 2.25 0 001.423 1.423l1.933.394-1.933.394a2.25 2.25 0 00-1.423 1.423z" />
  </svg>
);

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
  borderBottomRightRadius: '8px',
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

const StreamingMessage = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: '12px',
  alignSelf: 'flex-start',
  maxWidth: '75%',
  alignItems: 'flex-start', // アイコンとメッセージの上端を揃える

  // モバイル: アイコン（上）+ メッセージ（下）の縦並び
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    gap: '8px',
    maxWidth: '100%',
  },
}));

const StreamingAvatar = styled(Box)(({ theme }) => ({
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  ...theme.typography.h5, // theme.typographyを使用（18px）
  boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)',
  flexShrink: 0,

  '& svg': {
    width: '20px',
    height: '20px',
    filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1))',
  },
}));

const StreamingIndicator = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(1.5, 2),
  backgroundColor: 'white',
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: '16px',
}));

const StreamingDots = styled(Box)({
  display: 'flex',
  gap: '4px',
});

const StreamingDot = styled('div')(({ theme }) => ({
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: theme.palette.primary.main,
  animation: 'pulse 1.4s infinite ease-in-out both',

  '&:nth-of-type(1)': {
    animationDelay: '-0.32s',
  },

  '&:nth-of-type(2)': {
    animationDelay: '-0.16s',
  },

  '@keyframes pulse': {
    '0%, 80%, 100%': {
      opacity: 0.3,
      transform: 'scale(0.8)',
    },
    '40%': {
      opacity: 1,
      transform: 'scale(1)',
    },
  },
}));

const StreamingText = styled('span')(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.text.secondary,
}));
