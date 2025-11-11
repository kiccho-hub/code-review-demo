'use client';

import { Box, Container, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';

// 型定義
interface Step {
  number: number;
  title: string;
  description: string;
}

// データ定義
const steps: Step[] = [
  {
    number: 1,
    title: 'コードを入力',
    description:
      'レビューしたいコードを入力フィールドに貼り付けます。全ユーザー共通で最大20,000文字まで対応。プログラミング言語は自動判定されます。',
  },
  {
    number: 2,
    title: 'レビュー方法を選択',
    description:
      'Chatモードで任意の観点から対話的にレビュー、またはレビュー観点（バグ検出、セキュリティ等）を選んでワンクリックレビューが可能です。',
  },
  {
    number: 3,
    title: 'フィードバックを確認',
    description:
      'AIが提供する改善提案やベストプラクティスを確認。コード例付きの詳細な説明で、問題点と解決策が明確になります。',
  },
  {
    number: 4,
    title: '継続的に改善',
    description:
      '改善後のコードを「適用」ボタンでセット。さらにレビューを重ねることで、段階的にコード品質を向上させていきます。',
  },
];

// メインコンポーネント
export const HowToSection = () => {
  return (
    <SectionContainer>
      <Container maxWidth="md">
        <SectionHeader>
          <SectionBadge>使い方</SectionBadge>
          <SectionTitle variant="h2">4ステップで高品質なコードへ</SectionTitle>
          <SectionDescription variant="body1">
            複雑な設定は不要。対話的なレビューで段階的にコード品質を向上させます。
          </SectionDescription>
        </SectionHeader>

        <StepsContainer>
          {steps.map((step) => (
            <StepRow key={step.number}>
              <StepNumber>{step.number}</StepNumber>
              <StepContent>
                <StepTitle variant="h6">{step.title}</StepTitle>
                <StepDescription variant="body2">
                  {step.description}
                </StepDescription>
              </StepContent>
            </StepRow>
          ))}
        </StepsContainer>
      </Container>
    </SectionContainer>
  );
};

// Styled Components
const SectionContainer = styled('section')({
  padding: '80px 24px',
  background: 'linear-gradient(180deg, #F0F9FF 0%, #E0E7FF 100%)',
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

const StepsContainer = styled(Box)({
  display: 'grid',
  gap: '48px',
});

const StepRow = styled(Box)({
  display: 'grid',
  gridTemplateColumns: 'auto 1fr',
  gap: '24px',
  alignItems: 'start',
});

const StepNumber = styled(Box)({
  width: '56px',
  height: '56px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '50%',
  background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
  color: 'white',
  fontSize: '28px',
  fontWeight: 700,
  flexShrink: 0,
});

const StepContent = styled(Box)({});

const StepTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h4,
  color: '#1F2937',
  marginBottom: '8px',
})) as typeof Typography;

const StepDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.body1,
  color: '#6B7280',
})) as typeof Typography;
