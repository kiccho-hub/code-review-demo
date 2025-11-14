'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  IconButton,
  styled,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { MODEL_NAMES, ROUTES } from '@/lib/constants';

const BANNER_DISMISSED_KEY = 'apiKeyBannerDismissed';

/**
 * APIキーバナーコンポーネント
 */
const ApiKeyBanner = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // SessionStorageから非表示フラグを確認
    const dismissed = sessionStorage.getItem(BANNER_DISMISSED_KEY);
    if (dismissed === 'true') {
      setIsVisible(false);
    }
  }, []);

  const handleDismiss = () => {
    // SessionStorageにフラグを保存
    sessionStorage.setItem(BANNER_DISMISSED_KEY, 'true');
    setIsVisible(false);
  };

  if (!isVisible) {
    return null;
  }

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
      <BannerActions>
        <BannerButton
          href={ROUTES.SETTINGS}
          data-testid="register-api-key-button"
        >
          APIキーを登録する
        </BannerButton>
        <IconButton
          onClick={handleDismiss}
          size="small"
          data-testid="dismiss-banner-button"
          sx={{
            color: 'rgba(0, 0, 0, 0.6)',
            '&:hover': {
              backgroundColor: 'rgba(0, 0, 0, 0.1)',
            },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </BannerActions>
    </Banner>
  );
};

export default ApiKeyBanner;

const Banner = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5, 3),
  background: `linear-gradient(90deg, ${theme.palette.warning.light} 0%, #FEF3C7 100%)`,
  borderBottom: `1px solid ${theme.palette.warning.main}`,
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

  // モバイル対応（gapを縮小）
  [theme.breakpoints.down('sm')]: {
    gap: theme.spacing(1),
  },
}));

const BannerIcon = styled('span')(({ theme }) => ({
  ...theme.typography.h4, // theme.typographyを使用（20px）

  // モバイル対応（少し小さく）
  [theme.breakpoints.down('sm')]: {
    ...theme.typography.body1, // theme.typographyを使用（16px）
  },
}));

const BannerText = styled('span')(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.text.secondary,
  lineHeight: 1.5,

  // モバイル対応（さらに小さく、行間調整）
  [theme.breakpoints.down('sm')]: {
    ...theme.typography.caption, // theme.typographyを使用（12px）
    lineHeight: 1.4,
  },
}));

const BannerActions = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

const BannerButton = styled('a')(({ theme }) => ({
  padding: theme.spacing(1, 2),
  backgroundColor: theme.palette.warning.main,
  color: 'white',
  border: 'none',
  borderRadius: theme.shape.borderRadius,
  ...theme.typography.body2,
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'background-color 0.2s ease',
  whiteSpace: 'nowrap',
  textDecoration: 'none',
  display: 'inline-block',

  '&:hover': {
    backgroundColor: theme.palette.warning.dark,
  },

  [theme.breakpoints.down('sm')]: {
    ...theme.typography.caption,
    padding: theme.spacing(0.75, 1.5),
  },
}));
