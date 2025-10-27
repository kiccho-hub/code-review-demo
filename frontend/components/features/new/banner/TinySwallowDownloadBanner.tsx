'use client';

import { Box, styled, useMediaQuery, useTheme } from '@mui/material';

interface TinySwallowDownloadBannerProps {
  onClick: () => void;
}

/**
 * TinySwallowダウンロードバナーコンポーネント
 * ApiKeyBannerと同じデザインパターンを使用
 */
const TinySwallowDownloadBanner = ({
  onClick,
}: TinySwallowDownloadBannerProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Banner data-testid="tinyswallow-download-banner">
      <BannerContent>
        <BannerIcon>🐦</BannerIcon>
        <BannerText>
          {isMobile
            ? 'TinySwallowをダウンロード'
            : 'TinySwallow-1.5Bをダウンロードして、オフラインでコードレビューを受けましょう'}
        </BannerText>
      </BannerContent>
      <BannerButton onClick={onClick} data-testid="download-tinyswallow-button">
        ダウンロード
      </BannerButton>
    </Banner>
  );
};

export default TinySwallowDownloadBanner;

const Banner = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5, 3),
  background: 'linear-gradient(90deg, #DBEAFE 0%, #BFDBFE 100%)',
  borderBottom: `1px solid ${theme.palette.primary.main}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(2),

  [theme.breakpoints.down('sm')]: {
    gap: theme.spacing(1),
    padding: theme.spacing(1.5, 2),
  },
}));

const BannerContent = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),

  [theme.breakpoints.down('sm')]: {
    gap: theme.spacing(1),
  },
}));

const BannerIcon = styled('span')(({ theme }) => ({
  ...theme.typography.h4, // 20px

  [theme.breakpoints.down('sm')]: {
    ...theme.typography.body1, // 16px
  },
}));

const BannerText = styled('span')(({ theme }) => ({
  ...theme.typography.body2, // 14px
  color: theme.palette.text.secondary,
  lineHeight: 1.5,

  [theme.breakpoints.down('sm')]: {
    ...theme.typography.caption, // 12px
    lineHeight: 1.4,
  },
}));

const BannerButton = styled('button')(({ theme }) => ({
  padding: theme.spacing(1, 2),
  backgroundColor: theme.palette.primary.main,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  ...theme.typography.body2, // 14px
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'background-color 0.2s ease',
  whiteSpace: 'nowrap',

  '&:hover': {
    backgroundColor: theme.palette.primary.dark,
  },

  [theme.breakpoints.down('sm')]: {
    ...theme.typography.caption, // 12px
    padding: theme.spacing(0.75, 1.5),
  },
}));
