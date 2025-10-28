'use client';

/**
 * ChatUI初期状態表示コンポーネント
 * メッセージが空の時に表示されるWelcomeメッセージと操作ガイド
 */

import { Box, styled, Typography } from '@mui/material';

/**
 * ✨ SparklesアイコンSVG
 */
const SparklesIcon = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M12 3L13.5 7.5L18 9L13.5 10.5L12 15L10.5 10.5L6 9L10.5 7.5L12 3Z"
      fill="url(#sparkle-gradient-1)"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19 3L19.5 4.5L21 5L19.5 5.5L19 7L18.5 5.5L17 5L18.5 4.5L19 3Z"
      fill="url(#sparkle-gradient-2)"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19 16L19.5 17.5L21 18L19.5 18.5L19 20L18.5 18.5L17 18L18.5 17.5L19 16Z"
      fill="url(#sparkle-gradient-3)"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <defs>
      <linearGradient
        id="sparkle-gradient-1"
        x1="6"
        y1="3"
        x2="18"
        y2="15"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#3B82F6" />
        <stop offset="1" stopColor="#8B5CF6" />
      </linearGradient>
      <linearGradient
        id="sparkle-gradient-2"
        x1="17"
        y1="3"
        x2="21"
        y2="7"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#8B5CF6" />
        <stop offset="1" stopColor="#EC4899" />
      </linearGradient>
      <linearGradient
        id="sparkle-gradient-3"
        x1="17"
        y1="16"
        x2="21"
        y2="20"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#EC4899" />
        <stop offset="1" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
  </svg>
);

/**
 * 🔍 コードアイコンSVG
 */
const CodeIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M8 8L4 12L8 16"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M16 8L20 12L16 16"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14 4L10 20"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * 💬 チャットアイコンSVG
 */
const ChatIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M8 9H16M8 13H14M6 21H5C3.89543 21 3 20.1046 3 19V5C3 3.89543 3.89543 3 5 3H19C20.1046 3 21 3.89543 21 5V19C21 20.1046 20.1046 21 19 21H13L8 21Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * 🤖 AIアイコンSVG
 */
const AIIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle
      cx="12"
      cy="12"
      r="9"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="9" cy="10" r="1.5" fill="currentColor" />
    <circle cx="15" cy="10" r="1.5" fill="currentColor" />
    <path
      d="M9 15C9 15 10 17 12 17C14 17 15 15 15 15"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ChatEmptyState = () => {
  return (
    <EmptyStateContainer>
      {/* アイコンとタイトル */}
      <HeaderSection>
        <IconWrapper>
          <SparklesIcon />
        </IconWrapper>
        <WelcomeTitle>AIコードレビューアーへようこそ</WelcomeTitle>
      </HeaderSection>

      {/* モデル選択ガイド */}
      <GuideSection>
        <GuideTitle>選べる2つのAIモデル</GuideTitle>
        <GuideList>
          <GuideItem>
            <GuideIcon>
              <AIIcon />
            </GuideIcon>
            <GuideContent>
              <GuideItemTitle>TinySwallow（オンデバイス）</GuideItemTitle>
              <GuideItemDescription>
                ブラウザ上で動作する軽量モデル。オフライン対応、APIコストゼロで高速なレビューを提供します
              </GuideItemDescription>
            </GuideContent>
          </GuideItem>

          <GuideItem>
            <GuideIcon>
              <AIIcon />
            </GuideIcon>
            <GuideContent>
              <GuideItemTitle>GPT-4o（クラウド）</GuideItemTitle>
              <GuideItemDescription>
                OpenAIの最新モデル。高度な推論能力と最新知識で、複雑なコード分析や詳細なアドバイスを提供します
              </GuideItemDescription>
            </GuideContent>
          </GuideItem>
        </GuideList>
      </GuideSection>

      {/* 表示モードガイド */}
      <GuideSection>
        <GuideTitle>2つの使い方</GuideTitle>
        <GuideList>
          <GuideItem>
            <GuideIcon>
              <ChatIcon />
            </GuideIcon>
            <GuideContent>
              <GuideItemTitle>Chatで自由に質問・改善依頼</GuideItemTitle>
              <GuideItemDescription>
                AIとの対話を通じて、自由に質問や改善の依頼が可能。会話履歴を確認しながら、柔軟にコードを改善できます
              </GuideItemDescription>
            </GuideContent>
          </GuideItem>

          <GuideItem>
            <GuideIcon>
              <CodeIcon />
            </GuideIcon>
            <GuideContent>
              <GuideItemTitle>
                レビュー観点を選択してサクッとレビュー
              </GuideItemTitle>
              <GuideItemDescription>
                「バグ検出」「セキュリティ」など観点を選択して、素早くコードレビューを実行。効率的にコード品質を向上できます
              </GuideItemDescription>
            </GuideContent>
          </GuideItem>
        </GuideList>
      </GuideSection>
    </EmptyStateContainer>
  );
};

export default ChatEmptyState;

// Styled Components

const EmptyStateContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: theme.spacing(6, 4),
  maxWidth: '800px',
  margin: '0 auto',
  gap: theme.spacing(6),

  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(4, 2),
    gap: theme.spacing(4),
  },
}));

const HeaderSection = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.spacing(2),
  textAlign: 'center',
}));

const IconWrapper = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '80px',
  height: '80px',
  borderRadius: '50%',
  background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)',
  color: 'white',
  boxShadow: '0 10px 25px -5px rgba(59, 130, 246, 0.3)',
  animation: 'float 3s ease-in-out infinite',

  '@keyframes float': {
    '0%, 100%': {
      transform: 'translateY(0)',
    },
    '50%': {
      transform: 'translateY(-10px)',
    },
  },

  [theme.breakpoints.down('sm')]: {
    width: '64px',
    height: '64px',
  },
}));

const WelcomeTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h3, // 30px、fontWeight: 700
  background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)',
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  backgroundClip: 'text',

  [theme.breakpoints.down('sm')]: {
    ...theme.typography.h4, // モバイルは24px
  },
})) as typeof Typography;

const GuideSection = styled(Box)(({ theme }) => ({
  width: '100%',
  backgroundColor: theme.palette.grey[50],
  borderRadius: theme.spacing(2),
  padding: theme.spacing(4),
  border: `1px solid ${theme.palette.grey[200]}`,

  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(3, 2),
  },
}));

const GuideTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h5, // 20px、fontWeight: 600
  marginBottom: theme.spacing(3),
  color: theme.palette.text.primary,
})) as typeof Typography;

const GuideList = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(3),
}));

const GuideItem = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
  alignItems: 'flex-start',

  [theme.breakpoints.down('sm')]: {
    gap: theme.spacing(1.5),
  },
}));

const GuideIcon = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '40px',
  height: '40px',
  borderRadius: '8px',
  backgroundColor: 'white',
  color: theme.palette.primary.main,
  flexShrink: 0,
  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',

  [theme.breakpoints.down('sm')]: {
    width: '36px',
    height: '36px',
  },
}));

const GuideContent = styled(Box)({
  flex: 1,
});

const GuideItemTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h6, // 16px、fontWeight: 600
  marginBottom: theme.spacing(0.5),
  color: theme.palette.text.primary,
})) as typeof Typography;

const GuideItemDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2, // 14px
  color: theme.palette.grey[600],
})) as typeof Typography;
