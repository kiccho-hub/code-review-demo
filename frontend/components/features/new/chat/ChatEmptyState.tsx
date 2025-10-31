'use client';

/**
 * ChatUI初期状態表示コンポーネント
 * メッセージが空の時に表示されるWelcomeメッセージと操作ガイド
 */

import { Box, styled, Typography } from '@mui/material';
import { AIIcon, ChatIcon, CodeIcon, SparklesIcon } from '@/components/ui/icon';

const ChatEmptyState = () => {
  // SVG gradient用の固定ID（SSR/CSR間のhydration mismatch回避）
  const gradient1Id = 'chat-empty-sparkles-gradient-1';
  const gradient2Id = 'chat-empty-sparkles-gradient-2';
  const gradient3Id = 'chat-empty-sparkles-gradient-3';

  return (
    <EmptyStateContainer>
      {/* アイコンとタイトル */}
      <HeaderSection>
        <IconWrapper>
          <SparklesIcon
            gradient1Id={gradient1Id}
            gradient2Id={gradient2Id}
            gradient3Id={gradient3Id}
          />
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
