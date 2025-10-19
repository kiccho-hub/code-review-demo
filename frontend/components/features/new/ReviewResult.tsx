'use client';

import { Box, IconButton, styled } from '@mui/material';
import ReactMarkdown from 'react-markdown';
import { Components } from 'react-markdown';

// レビュー結果のProps
interface ReviewResultProps {
  content: string;
  modelName: string;
  timestamp: string;
  onCopy?: () => void;
  onRegenerate?: () => void;
}

// ReviewResultコンポーネント
const ReviewResult = ({
  content,
  modelName,
  timestamp,
  onCopy,
  onRegenerate,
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
      {/* AIアバター（Sparkles SVGアイコン） */}
      <MessageAvatar>
        <SparklesIcon />
      </MessageAvatar>

      {/* メッセージコンテンツ */}
      <MessageContent>
        <MessageBubble>
          <ReactMarkdown components={components}>{content}</ReactMarkdown>
        </MessageBubble>

        {/* メタ情報（モデル名・タイムスタンプ・再生成ボタン） */}
        <MessageHeader>
          <MessageMeta>
            <span>{modelName}</span>
            <span>•</span>
            <span>{timestamp}</span>
          </MessageMeta>

          {/* 再生成ボタン（右側に配置） */}
          <IconButton
            onClick={onRegenerate}
            size="small"
            data-testid="regenerate-button"
            sx={{
              color: (theme) => theme.palette.grey[600],
              '&:hover': {
                backgroundColor: (theme) => theme.palette.grey[100],
              },
            }}
          >
            <RegenerateIcon />
          </IconButton>
        </MessageHeader>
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

// 再生成アイコン
const RegenerateIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor">
    <path d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" />
  </svg>
);

// Styled Components

const MessageContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(1.5),
  maxWidth: '75%',
  alignSelf: 'flex-start',
  alignItems: 'flex-start', // アイコンとメッセージの上端を揃える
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

  // モバイル: アイコン（上）+ メッセージ（下）の縦並び
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    gap: theme.spacing(1),
    maxWidth: '100%',
  },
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
  fontSize: '1.125rem',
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
  fontSize: '1rem',
  lineHeight: 1.6,
  backgroundColor: 'white',
  border: `1px solid ${theme.palette.grey[300]}`,
  color: theme.palette.text.primary,
  borderBottomLeftRadius: '8px',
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
    fontSize: '1rem',
    fontWeight: 600,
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

const MessageHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginTop: theme.spacing(1),
}));

const MessageMeta = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  fontSize: '0.75rem',
  color: theme.palette.grey[600],

  '& > span:first-of-type': {
    fontWeight: 600,
  },
}));
