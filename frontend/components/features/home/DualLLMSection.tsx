'use client';

import { Box, Container, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { CheckIcon } from '@/components/ui/icon';

// 型定義
interface LLMModel {
  name: string;
  subtitle: string;
  description: string;
  features: string[];
}

// データ定義
const models: LLMModel[] = [
  {
    name: 'TinySwallow-1.5B',
    subtitle: 'オンデバイスAI - WebAssembly',
    description:
      '初回のみ約1GBのモデルダウンロードが必要です。その後はオフラインで利用可能。',
    features: [
      'ブラウザ内で完結（ネット接続不要）',
      'APIコストゼロ',
      '機密コードも安心',
      'レスポンス速度: 中速〜高速',
    ],
  },
  {
    name: 'GPT-4o',
    subtitle: 'クラウドAI - OpenAI API',
    description: '設定ページで自身のAPIキーを登録すると使用できます。',
    features: [
      '最新知識・高度な推論能力',
      '複雑なコード分析に最適',
      'ストリーミング応答',
      'レスポンス速度: 高速',
    ],
  },
];

// メインコンポーネント
export const DualLLMSection = () => {
  return (
    <SectionContainer>
      <Container maxWidth="lg">
        <SectionHeader>
          <SectionBadge>モデルの特徴紹介</SectionBadge>
          <SectionTitle variant="h2">2つのAIを使い分ける</SectionTitle>
          <SectionDescription variant="body1">
            状況に応じて最適なAIモデルを選択。柔軟性と品質を両立します。
          </SectionDescription>
        </SectionHeader>

        <ModelGrid>
          {models.map((model, index) => (
            <ModelCard key={index}>
              <ModelName variant="h4">{model.name}</ModelName>
              <ModelSubtitle variant="h6">{model.subtitle}</ModelSubtitle>
              <ModelDescription>{model.description}</ModelDescription>
              <FeatureList>
                {model.features.map((feature, featureIndex) => (
                  <FeatureItem key={featureIndex}>
                    <CheckIcon />
                    <FeatureText>{feature}</FeatureText>
                  </FeatureItem>
                ))}
              </FeatureList>
            </ModelCard>
          ))}
        </ModelGrid>

        <Tip>
          💡 <TipBold>使い分けのコツ：</TipBold>
          機密性の高いコードやオフライン環境ではTinySwallowを、
          最新技術や複雑な分析が必要な場合はGPT-4oを選択しましょう。
        </Tip>
      </Container>
    </SectionContainer>
  );
};

// Styled Components
const SectionContainer = styled('section')({
  padding: '80px 24px',
  background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
  color: 'white',
});

const SectionHeader = styled(Box)({
  textAlign: 'center',
  marginBottom: '64px',
});

const SectionBadge = styled('span')({
  display: 'inline-block',
  background: 'rgba(255, 255, 255, 0.2)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255, 255, 255, 0.3)',
  color: 'white',
  padding: '6px 16px',
  borderRadius: '9999px',
  fontSize: '14px',
  fontWeight: 500,
  marginBottom: '16px',
});

const SectionTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h2,
  color: 'white',
  marginBottom: '16px',
})) as typeof Typography;

const SectionDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.h5,
  color: 'rgba(255, 255, 255, 0.9)',
})) as typeof Typography;

const ModelGrid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: '32px',
  marginBottom: '48px',
  [theme.breakpoints.up('md')]: {
    gridTemplateColumns: 'repeat(2, 1fr)',
  },
}));

const ModelCard = styled(Box)({
  padding: '32px',
  background: 'rgba(255, 255, 255, 0.1)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  borderRadius: '16px',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    background: 'rgba(255, 255, 255, 0.15)',
    transform: 'translateY(-4px)',
  },
});

const ModelName = styled(Typography)(({ theme }) => ({
  ...theme.typography.h4,
  color: 'white',
  marginBottom: '8px',
  fontWeight: 700,
})) as typeof Typography;

const ModelSubtitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.body1,
  color: 'rgba(255, 255, 255, 0.8)',
  marginBottom: '12px',
})) as typeof Typography;

const ModelDescription = styled('p')({
  margin: '0 0 24px 0',
  fontSize: '14px',
  color: 'rgba(255, 255, 255, 0.7)',
  lineHeight: 1.6,
});

const FeatureList = styled('ul')({
  listStyle: 'none',
  padding: 0,
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
});

const FeatureItem = styled('li')({
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  color: 'rgba(255, 255, 255, 0.9)',
});

const FeatureText = styled('p')({
  margin: 0,
  fontSize: '16px',
});

const Tip = styled(Typography)({
  textAlign: 'center',
  fontSize: '16px',
  padding: '24px',
  background: 'rgba(255, 255, 255, 0.1)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  borderRadius: '12px',
  color: 'rgba(255, 255, 255, 0.95)',
  lineHeight: 1.6,
});

const TipBold = styled('strong')({
  fontWeight: 600,
});
