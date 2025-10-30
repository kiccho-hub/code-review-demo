'use client';

import { alpha, Box, styled } from '@mui/material';
import type { ReactNode } from 'react';

/**
 * バナーの重要度レベル
 * - info: 情報（青系）
 * - warning: 警告（黄色系）
 * - error: エラー（赤系）
 * - success: 成功（緑系）
 */
type BannerSeverity = 'info' | 'warning' | 'error' | 'success';

interface BannerProps {
  severity: BannerSeverity;
  icon?: ReactNode;
  title: string;
  description: string;
}

/**
 * 共通バナーコンポーネント
 * 情報、警告、エラーを統一されたスタイルで表示
 */
const Banner = ({ severity, icon, title, description }: BannerProps) => {
  return (
    <BannerContainer severity={severity}>
      <BannerHeader>
        {icon && icon}
        <BannerTitle>{title}</BannerTitle>
      </BannerHeader>
      <BannerDescription>{description}</BannerDescription>
    </BannerContainer>
  );
};

export default Banner;

// Styled Components

const BannerContainer = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'severity',
})<{ severity: BannerSeverity }>(({ theme, severity }) => {
  // 重要度に応じた色設定
  const colorMap = {
    info: {
      background: alpha(theme.palette.info.light, 0.9),
      border: theme.palette.info.main,
    },
    warning: {
      background: alpha(theme.palette.warning.light, 0.2),
      border: theme.palette.warning.main,
    },
    error: {
      background: alpha(theme.palette.error.light, 0.9),
      border: theme.palette.error.main,
    },
    success: {
      background: alpha(theme.palette.success.light, 0.9),
      border: theme.palette.success.main,
    },
  };

  const colors = colorMap[severity];

  return {
    backgroundColor: colors.background,
    border: `1px solid ${colors.border}`,
    borderRadius: '8px',
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),

    [theme.breakpoints.down('sm')]: {
      padding: theme.spacing(1),
    },
  };
});

const BannerHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(0.5),

  // アイコンのスタイル（SVGとMUIアイコン両対応）
  '& > svg': {
    fontSize: '1.25rem',
    flexShrink: 0,
  },
}));

const BannerTitle = styled('span')(({ theme }) => ({
  fontWeight: 600,
  ...theme.typography.body2,
  color: theme.palette.text.primary,
}));

const BannerDescription = styled('span')(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.palette.text.secondary,
  display: 'block',
}));
