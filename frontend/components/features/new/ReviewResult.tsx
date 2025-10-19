'use client';

import { useState } from 'react';
import { Box, IconButton, styled } from '@mui/material';
import ReactMarkdown from 'react-markdown';
import { Components } from 'react-markdown';
import { DiffViewer } from './DiffViewer';

// レビュー結果のProps
interface ReviewResultProps {
  content: string;
  modelName: string;
  timestamp: string;
  reviewStyle?: 'review' | 'explain';
  originalCode?: string;
  onCopy?: () => void;
}

// ReviewResultコンポーネント
const ReviewResult = ({
  content,
  modelName,
  timestamp,
  reviewStyle = 'review',
  originalCode,
  onCopy,
}: ReviewResultProps) => {
  console.log('[ReviewResult] reviewStyle:', reviewStyle);
  console.log('[ReviewResult] originalCode length:', originalCode?.length || 0);
  console.log(
    '[ReviewResult] originalCode preview:',
    originalCode?.substring(0, 50)
  );

  // 差分表示の状態管理
  const [showDiff, setShowDiff] = useState(false);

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

  // コードブロックの有無を判定する関数
  const hasCodeBlock = (markdown: string): boolean => {
    const hasBlock = /```[\w]*\n[\s\S]*?\n```/.test(markdown);
    console.log(
      '[ReviewResult] hasCodeBlock:',
      hasBlock,
      'markdown length:',
      markdown.length
    );
    return hasBlock;
  };

  // Markdownからコードブロックを抽出（改善されたコード）
  const extractImprovedCode = (markdown: string): string => {
    const codeBlockRegex = /```[\w]*\n([\s\S]*?)\n```/;
    const match = markdown.match(codeBlockRegex);
    const code = match ? match[1] : '';
    console.log(
      '[ReviewResult] extractImprovedCode - extracted length:',
      code.length
    );
    return code;
  };

  // Markdownから言語を抽出
  const extractLanguageFromMarkdown = (markdown: string): string => {
    const match = markdown.match(/```(\w+)/);
    const lang = match && match[1] ? match[1] : 'plaintext';
    console.log('[ReviewResult] extractLanguageFromMarkdown:', lang);
    return lang;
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

        {/* モデル名・タイムスタンプ */}
        <MessageMeta>
          <span>{modelName}</span>
          <span>•</span>
          <span>{timestamp}</span>
        </MessageMeta>

        {/* 差分比較ボタン（レビューモード時のみ、かつコードブロックがある場合のみ） */}
        {reviewStyle === 'review' && originalCode && hasCodeBlock(content) && (
          <DiffButton
            onClick={() => setShowDiff(!showDiff)}
            size="small"
            data-testid="diff-button"
          >
            {showDiff ? 'コード比較を閉じる' : 'コード比較を表示'}
          </DiffButton>
        )}
      </SystemAvatarRow>

      {/* メッセージコンテンツ */}
      <MessageContent>
        <MessageBubble>
          <ReactMarkdown components={components}>{content}</ReactMarkdown>
        </MessageBubble>

        {/* 差分ビューア（ボタンクリック時のみ表示） */}
        {showDiff && originalCode && hasCodeBlock(content) && (
          <Box sx={{ mt: 2 }}>
            <DiffViewer
              originalCode={originalCode}
              modifiedCode={extractImprovedCode(content)}
              language={extractLanguageFromMarkdown(content)}
            />
          </Box>
        )}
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

const DiffButton = styled(IconButton)(({ theme }) => ({
  marginLeft: 'auto',
  color: theme.palette.grey[600],
  padding: theme.spacing(0.5, 1),
  fontSize: '12px',
  fontWeight: 500,

  '&:hover': {
    backgroundColor: theme.palette.grey[100],
    color: theme.palette.primary.main,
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
