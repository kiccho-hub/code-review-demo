'use client';

import { Box, Container, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  ChartIcon,
  CheckCircleIcon,
  InfoIcon,
  LightningIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@/components/ui/icon';

// 型定義
interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
}

// データ定義
const features: Feature[] = [
  {
    icon: <SparklesIcon />,
    title: 'デュアルLLM対応',
    description:
      'オンデバイスのTinySwallow-1.5BとクラウドベースのGPT-4oを自由に切り替え。用途に応じて最適なAIモデルを選択できます。',
  },
  {
    icon: <LightningIcon />,
    title: '継続的な対話',
    description:
      'チャット形式でAIと対話しながらコードを改善。質問を重ねることで、より深い理解と具体的な改善案を得られます。',
  },
  {
    icon: <ChartIcon />,
    title: '履歴管理',
    description:
      '過去のレビューを検索・確認可能。モデル、言語、期間でフィルタリングして、必要な情報にすぐアクセスできます。',
  },
  {
    icon: <InfoIcon />,
    title: 'オフライン対応',
    description:
      'インターネット接続がなくてもTinySwallowでレビュー可能。キャッシュされた履歴も読み取り専用でアクセスできます。',
  },
  {
    icon: <ShieldCheckIcon />,
    title: 'セキュリティ重視',
    description:
      'APIキーはGoogle Cloud KMSで暗号化。ユーザー自身のキーを使用し、平文保存は一切ありません。',
  },
  {
    icon: <CheckCircleIcon />,
    title: 'コストゼロ運用',
    description:
      'TinySwallowは完全無料。GPT-4oは自分のAPIキーで利用するため、サービス利用料は一切かかりません。',
  },
];

// メインコンポーネント
export const FeaturesSection = () => {
  return (
    <SectionContainer>
      <Container maxWidth="lg">
        <SectionHeader>
          <SectionBadge>主な機能</SectionBadge>
          <SectionTitle variant="h2">あなたの開発を加速する機能</SectionTitle>
          <SectionDescription variant="body1">
            シンプルで強力。必要な機能がすべて揃っています。
          </SectionDescription>
        </SectionHeader>

        <FeatureGrid>
          {features.map((feature, index) => (
            <FeatureCard key={index}>
              <IconContainer>{feature.icon}</IconContainer>
              <FeatureTitle variant="h6">{feature.title}</FeatureTitle>
              <FeatureDescription variant="body2">
                {feature.description}
              </FeatureDescription>
            </FeatureCard>
          ))}
        </FeatureGrid>
      </Container>
    </SectionContainer>
  );
};

// Styled Components
const SectionContainer = styled('section')({
  padding: '80px 24px',
  backgroundColor: '#F9FAFB',
});

const SectionHeader = styled(Box)({
  textAlign: 'center',
  marginBottom: '64px',
});

const SectionBadge = styled('span')({
  display: 'inline-block',
  background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
  color: 'white',
  padding: '6px 16px',
  borderRadius: '9999px',
  fontSize: '14px',
  fontWeight: 500,
  marginBottom: '16px',
});

const SectionTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h2,
  color: '#1F2937',
  marginBottom: '16px',
})) as typeof Typography;

const SectionDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.h5,
  color: '#6B7280',
})) as typeof Typography;

const FeatureGrid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: '32px',
  [theme.breakpoints.up('sm')]: {
    gridTemplateColumns: 'repeat(2, 1fr)',
  },
  [theme.breakpoints.up('md')]: {
    gridTemplateColumns: 'repeat(3, 1fr)',
  },
}));

const FeatureCard = styled(Box)({
  padding: '32px',
  background: 'white',
  borderRadius: '16px',
  boxShadow:
    '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  height: '100%',
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow:
      '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  },
});

const IconContainer = styled(Box)({
  width: '48px',
  height: '48px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '12px',
  background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
  color: 'white',
  marginBottom: '16px',
});

const FeatureTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h5,
  color: '#1F2937',
  marginBottom: '12px',
})) as typeof Typography;

const FeatureDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.body1,
  color: '#6B7280',
})) as typeof Typography;
