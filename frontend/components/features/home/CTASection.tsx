'use client';

import { Container, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { CTAButtons } from '@/components/features/home';

// メインコンポーネント
export const CTASection = () => {
  return (
    <CTAContainer>
      <Container maxWidth="md">
        <CTATitle variant="h2">今すぐコードレビューを始めよう</CTATitle>

        <CTASubtitle variant="body1">
          まずはゲストモードで基本機能を体験。
          <br />
          気に入ったらログインして全機能を解放しましょう。
        </CTASubtitle>

        <CTAButtons />

        <LoginBenefits variant="body2">
          ✨ <BenefitsBold>ログインすると:</BenefitsBold>{' '}
          GPT-4o利用、履歴保存、複数デバイス同期、APIキー暗号化管理
        </LoginBenefits>
      </Container>
    </CTAContainer>
  );
};

// Styled Components
const CTAContainer = styled('section')(({ theme }) => ({
  padding: '80px 24px',
  background: 'linear-gradient(135deg, #60A5FA 0%, #C084FC 50%, #60A5FA 100%)',
  backgroundSize: '400% 400%',
  animation: 'gradientShift 15s ease infinite',
  textAlign: 'center',
  '@keyframes gradientShift': {
    '0%, 100%': { backgroundPosition: '0% 50%' },
    '50%': { backgroundPosition: '100% 50%' },
  },
  [theme.breakpoints.down('sm')]: {
    padding: '60px 24px',
  },
}));

const CTATitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h2,
  color: 'white',
  marginBottom: '24px',
})) as typeof Typography;

const CTASubtitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h5,
  color: 'rgba(255, 255, 255, 0.9)',
  marginBottom: '40px',
})) as typeof Typography;

const LoginBenefits = styled(Typography)(({ theme }) => ({
  marginTop: '24px',
  color: 'rgba(255, 255, 255, 0.9)',
  fontSize: '16px',
  lineHeight: 1.6,
  [theme.breakpoints.down('sm')]: {
    fontSize: '14px',
  },
})) as typeof Typography;

const BenefitsBold = styled('strong')({
  fontWeight: 600,
});
