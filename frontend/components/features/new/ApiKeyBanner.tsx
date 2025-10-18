'use client';

import { Box, styled, useMediaQuery, useTheme } from '@mui/material';
import { MODEL_NAMES, ROUTES } from '@/lib/constants';

// APIキーバナーコンポーネント
const ApiKeyBanner = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Banner data-testid="api-key-banner">
      <BannerContent>
        <BannerIcon>⚡</BannerIcon>
        <BannerText>
          {isMobile
            ? `${MODEL_NAMES.GPT4O}を有効化`
            : `${MODEL_NAMES.GPT4O}を有効化して、より高度なコードレビューを受けましょう`}
        </BannerText>
      </BannerContent>
      <BannerButton
        href={ROUTES.SETTINGS}
        data-testid="register-api-key-button"
      >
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

  // モバイル対応（横並びを維持、左右に配置）
  [theme.breakpoints.down('sm')]: {
    gap: theme.spacing(1),
    padding: theme.spacing(1.5, 2),
  },
}));

const BannerContent = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),

  // モバイル対応（gapを縮小）
  [theme.breakpoints.down('sm')]: {
    gap: theme.spacing(1),
  },
}));

const BannerIcon = styled('span')(({ theme }) => ({
  fontSize: '1.25rem',

  // モバイル対応（少し小さく）
  [theme.breakpoints.down('sm')]: {
    fontSize: '1rem',
  },
}));

const BannerText = styled('span')(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.text.secondary,
  lineHeight: 1.5,

  // モバイル対応（さらに小さく、行間調整）
  [theme.breakpoints.down('sm')]: {
    fontSize: '0.75rem',
    lineHeight: 1.4,
  },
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

  // モバイル対応（コンパクト化）
  [theme.breakpoints.down('sm')]: {
    fontSize: '0.75rem',
    padding: theme.spacing(0.75, 1.5),
  },
}));
