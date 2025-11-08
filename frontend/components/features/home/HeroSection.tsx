'use client';

import { Box, Container, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { CTAButtons } from '@/components/features/home';

// メインコンポーネント
export const HeroSection = () => {
  return (
    <HeroContainer>
      <RotatingBackground />
      <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1 }}>
        <Badge>デュアルLLM対応 AIコードレビュー</Badge>

        <GradientTitle variant="h1">コードの品質を次のレベルへ</GradientTitle>

        <Subtitle variant="h5">
          TinySwallow-1.5BとGPT-4oのデュアルLLMで、いつでもどこでも高品質なコードレビュー。
          <br />
          オフライン対応、履歴管理、継続的な対話で、あなたの開発をサポートします。
        </Subtitle>

        <CTAButtons />

        <GuestModeNote variant="body2">
          ※ゲストモードではTinySwallowのみ利用可能です
        </GuestModeNote>
      </Container>
    </HeroContainer>
  );
};

// Styled Components
const HeroContainer = styled('section')(({ theme }) => ({
  position: 'relative',
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  overflow: 'hidden',
  background: 'linear-gradient(135deg, #60A5FA 0%, #C084FC 50%, #60A5FA 100%)',
  backgroundSize: '400% 400%',
  animation: 'gradientShift 15s ease infinite',
  padding: '80px 24px',
  [theme.breakpoints.down('sm')]: {
    padding: '0 24px',
  },
  '@keyframes gradientShift': {
    '0%, 100%': { backgroundPosition: '0% 50%' },
    '50%': { backgroundPosition: '100% 50%' },
  },
  '@keyframes rotate': {
    '0%': { transform: 'rotate(0deg)' },
    '100%': { transform: 'rotate(360deg)' },
  },
}));

const RotatingBackground = styled(Box)({
  content: '""',
  position: 'absolute',
  top: '-50%',
  left: '-50%',
  width: '200%',
  height: '200%',
  background:
    'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
  animation: 'rotate 20s linear infinite',
});

const Badge = styled('span')(({ theme }) => ({
  display: 'inline-block',
  background: 'rgba(255, 255, 255, 0.2)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255, 255, 255, 0.3)',
  padding: '8px 16px',
  borderRadius: '9999px',
  fontSize: '14px',
  fontWeight: 500,
  color: 'white',
  marginBottom: '24px',
  [theme.breakpoints.down('sm')]: {
    marginBottom: '16px',
  },
}));

const GradientTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h1,
  marginBottom: '24px',
  background:
    'linear-gradient(135deg, rgb(37, 99, 235) 0%, rgb(124, 58, 237) 100%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  [theme.breakpoints.up('md')]: {
    fontSize: '5rem',
    lineHeight: 1.1,
  },
  [theme.breakpoints.down('sm')]: {
    marginBottom: '16px',
  },
})) as typeof Typography;

const Subtitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h5,
  fontWeight: 400,
  color: 'rgba(255, 255, 255, 0.9)',
  marginBottom: '48px',
  [theme.breakpoints.down('sm')]: {
    marginBottom: '32px',
  },
})) as typeof Typography;

const GuestModeNote = styled(Typography)(({ theme }) => ({
  marginTop: '16px',
  color: 'rgba(255, 255, 255, 0.8)',
  fontSize: '14px',
  [theme.breakpoints.down('sm')]: {
    fontSize: '13px',
  },
})) as typeof Typography;
