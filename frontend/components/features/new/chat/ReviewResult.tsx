'use client';

import { Box, IconButton, styled } from '@mui/material';
import ReactMarkdown, { type Components } from 'react-markdown';

// レビュー結果のProps
interface ReviewResultProps {
  content: string;
  modelName: string;
  timestamp: string;
  reviewStyle?: 'review' | 'explain';
  onCopy?: () => void;
  isGenerating?: boolean; // 生成中フラグ
}

// ReviewResultコンポーネント
const ReviewResult = ({
  content,
  modelName,
  timestamp,
  reviewStyle = 'review',
  onCopy,
  isGenerating = false,
}: ReviewResultProps) => {
  // コードブロックのコピー処理
  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      // onCopy はToast通知用（親コンポーネントで実装）
      onCopy?.();
    } catch (error) {
      console.error('Failed to copy code:', error);
    }
  };

  // ReactMarkdownのカスタムコンポーネント（コードブロックにコピーボタンを追加）
  const components: Components = {
    code: ({ node, className, children, ...props }) => {
      const isCodeBlock = className?.startsWith('language-');

      if (isCodeBlock) {
        // コードブロック内のコード文字列を取得（末尾の改行を削除）
        const codeString = String(children).replace(/\n$/, '');

        return (
          <CodeBlockContainer>
            {/* コピーボタン（右上に配置） */}
            <CopyButton
              onClick={() => handleCopyCode(codeString)}
              size="small"
              aria-label="コードをコピー"
            >
              <CopyIcon />
            </CopyButton>
            <CodeBlockScroll>
              <pre style={{ margin: 0 }}>
                <code className={className} {...props}>
                  {children}
                </code>
              </pre>
            </CodeBlockScroll>
          </CodeBlockContainer>
        );
      }

      // インラインコードの場合
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    },
  };

  return (
    <MessageContainer data-testid="review-result">
      {/* AIアバター + モデル名・時間の横並びヘッダー */}
      <SystemAvatarRow>
        {/* AIアバター（Sparkles SVGアイコン） */}
        <MessageAvatar>
          <SparklesIcon />
        </MessageAvatar>

        {/* モデル名・タイムスタンプ・生成中バッジ */}
        <MessageMeta>
          <span>{modelName}</span>
          <span>•</span>
          <span>{timestamp}</span>
          {isGenerating && <GeneratingBadge>生成中...</GeneratingBadge>}
        </MessageMeta>
      </SystemAvatarRow>

      {/* メッセージコンテンツ */}
      <MessageContent>
        <MessageBubble>
          {content === '' ? (
            <ThinkingContainer>
              <ThinkingDot delay={0} />
              <ThinkingDot delay={0.2} />
              <ThinkingDot delay={0.4} />
              <ThinkingText>回答を検討中</ThinkingText>
            </ThinkingContainer>
          ) : (
            <ReactMarkdown components={components}>{content}</ReactMarkdown>
          )}
        </MessageBubble>
      </MessageContent>
    </MessageContainer>
  );
};

export default ReviewResult;

// Sparklesアイコン（グラデーション背景付き）
const SparklesIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 22.5l-.394-1.933a2.25 2.25 0 00-1.423-1.423L12.75 18.75l1.933-.394a2.25 2.25 0 001.423-1.423l.394-1.933.394 1.933a2.25 2.25 0 001.423 1.423l1.933.394-1.933.394a2.25 2.25 0 00-1.423 1.423z" />
  </svg>
);

// コピーアイコン
const CopyIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor">
    <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
    <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
  </svg>
);

// Styled Components

const MessageContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
  maxWidth: '75%',
  alignSelf: 'flex-start',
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

  // モバイル: 最大幅100%
  [theme.breakpoints.down('sm')]: {
    maxWidth: '100%',
  },
}));

const SystemAvatarRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
}));

const MessageAvatar = styled(Box)(({ theme }) => ({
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

const MessageContent = styled(Box)({
  flex: 1,
  minWidth: 0, // モバイルでメッセージエリアを縮小可能に
  maxWidth: '100%', // 画面幅を超えない
});

const MessageBubble = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2, 2.5),
  borderRadius: '16px',
  ...theme.typography.body1, // theme.typographyを使用（16px、lineHeight: 1.5）
  backgroundColor: 'white',
  border: `1px solid ${theme.palette.grey[300]}`,
  color: theme.palette.text.primary,
  maxWidth: '100%', // 画面幅を超えない

  // テキストの折り返し
  wordWrap: 'break-word', // 長い単語を折り返す
  wordBreak: 'break-word', // 単語の途中でも折り返す
  overflowWrap: 'break-word', // 同上（別名）

  // Markdownスタイル
  '& p': {
    margin: theme.spacing(0, 0, 1.5),
    wordWrap: 'break-word',
    wordBreak: 'break-word',

    '&:last-child': {
      marginBottom: 0,
    },
  },

  '& h4': {
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(1),
    ...theme.typography.h6, // theme.typographyを使用（16px、fontWeight: 600）
    wordWrap: 'break-word',
  },

  '& ul, & ol': {
    paddingLeft: theme.spacing(3),
    margin: theme.spacing(1, 0),
  },

  '& li': {
    marginBottom: theme.spacing(1),
    wordWrap: 'break-word',
    wordBreak: 'break-word',
  },

  // リンクのスタイル
  '& a': {
    wordWrap: 'break-word',
    wordBreak: 'break-all', // URLは途中で折り返してもOK
  },

  // インラインコードのスタイル（コードブロック以外）
  '& code:not(pre code)': {
    backgroundColor: theme.palette.grey[100],
    padding: '2px 6px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '0.9em',
    wordWrap: 'break-word', // インラインコードも折り返す
  },
}));

// コードブロックのコンテナ（position: relativeでボタンのabsolute配置の基準）
const CodeBlockContainer = styled(Box)(({ theme }) => ({
  position: 'relative',
  backgroundColor: '#1E1E1E',
  borderRadius: '8px',
  margin: theme.spacing(1.5, 0),
  maxWidth: '100%', // 画面幅を超えない
  overflow: 'hidden', // 子要素のスクロールを制御
}));

// コードブロックの横スクロールコンテナ
const CodeBlockScroll = styled(Box)(({ theme }) => ({
  overflowX: 'auto', // 横スクロール有効
  overflowY: 'hidden',
  padding: theme.spacing(3),
  paddingTop: theme.spacing(5), // コピーボタンの分だけ上部に余白

  // スクロールバーのスタイル
  '&::-webkit-scrollbar': {
    height: '8px',
  },
  '&::-webkit-scrollbar-track': {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  '&::-webkit-scrollbar-thumb': {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: '4px',
    '&:hover': {
      backgroundColor: 'rgba(255, 255, 255, 0.4)',
    },
  },

  // pre/codeのスタイル
  '& pre': {
    margin: 0,
    whiteSpace: 'pre', // 改行を保持、折り返さない
    backgroundColor: 'transparent',

    '& code': {
      color: '#D4D4D4',
      fontFamily: 'monospace',
      fontSize: '14px',
      lineHeight: 1.6,
      backgroundColor: 'transparent',
      padding: 0,
      whiteSpace: 'pre', // 改行を保持
      wordWrap: 'normal', // 折り返さない
      wordBreak: 'normal', // 折り返さない
    },
  },
}));

// コピーボタン（コードブロック右上に配置）
const CopyButton = styled(IconButton)(({ theme }) => ({
  position: 'absolute',
  top: theme.spacing(1),
  right: theme.spacing(1),
  color: 'rgba(255, 255, 255, 0.6)',
  backgroundColor: 'rgba(255, 255, 255, 0.05)',
  padding: theme.spacing(0.75),
  zIndex: 1,
  transition: 'all 0.2s ease',

  '&:hover': {
    color: 'rgba(255, 255, 255, 1)',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },

  '& svg': {
    width: '16px',
    height: '16px',
  },
}));

const MessageMeta = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  ...theme.typography.caption, // theme.typographyを使用（12px）

  '& > span:first-of-type': {
    fontWeight: 600,
  },
}));

// 生成中バッジ
const GeneratingBadge = styled(Box)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  padding: theme.spacing(0.5, 1),
  borderRadius: '12px',
  backgroundColor: theme.palette.primary.main,
  color: 'white',
  ...theme.typography.caption,
  fontWeight: 600,
  marginLeft: theme.spacing(0.5),
  animation: 'pulse 1.5s ease-in-out infinite',

  '@keyframes pulse': {
    '0%, 100%': {
      opacity: 1,
    },
    '50%': {
      opacity: 0.7,
    },
  },
}));

// 「回答を検討中」コンテナ
const ThinkingContainer = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '8px 0',
});

// アニメーションするドット
const ThinkingDot = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'delay',
})<{ delay: number }>(({ theme, delay }) => ({
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: theme.palette.primary.main,
  animation: 'pulse 1.4s ease-in-out infinite',
  animationDelay: `${delay}s`,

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

// 「回答を検討中」テキスト
const ThinkingText = styled(Box)(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.palette.text.secondary,
  marginLeft: theme.spacing(0.5),
}));
