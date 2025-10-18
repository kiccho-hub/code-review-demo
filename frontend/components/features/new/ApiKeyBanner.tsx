'use client';

import { Box, styled } from '@mui/material';

// APIキーバナーコンポーネント
const ApiKeyBanner = () => {
  return (
    <Banner data-testid="api-key-banner">
      <BannerContent>
        <BannerIcon>⚡</BannerIcon>
        <BannerText>
          GPT-4oを有効化して、より高度なコードレビューを受けましょう
        </BannerText>
      </BannerContent>
      <BannerButton href="/settings" data-testid="register-api-key-button">
        APIキーを登録する
      </BannerButton>
    </Banner>
  );
};

export default ApiKeyBanner;

// Styled Components

const Banner = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5, 3),
  background: `linear-gradient(90deg, ${theme.palette.warning.light} 0%, #FEF3C7 100%)`,
  borderBottom: `1px solid ${theme.palette.warning.main}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(2),
}));

const BannerContent = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
}));

const BannerIcon = styled('span')({
  fontSize: '1.25rem',
});

const BannerText = styled('span')(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.text.secondary,
}));

const BannerButton = styled('a')(({ theme }) => ({
  padding: theme.spacing(1, 2),
  backgroundColor: theme.palette.warning.main,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  fontSize: '0.875rem',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'background-color 0.2s ease',
  whiteSpace: 'nowrap',
  textDecoration: 'none',
  display: 'inline-block',

  '&:hover': {
    backgroundColor: theme.palette.warning.dark,
  },
}));
