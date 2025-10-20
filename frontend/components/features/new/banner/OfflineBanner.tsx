'use client';

import { Box, styled, alpha } from '@mui/material';
import WifiOffIcon from '@mui/icons-material/WifiOff';

/**
 * オフライン状態を通知するバナーコンポーネント
 *
 * オフライン時の機能制限を明示的にユーザーに通知：
 * - GPT-4oが利用不可
 * - 履歴保存が利用不可
 * - TinySwallowのみ利用可能
 *
 * モバイルでは説明文を左端（アイコンの真下）から開始
 */
const OfflineBanner = () => {
  return (
    <BannerContainer>
      <BannerHeader>
        <WifiOffIcon color="warning" sx={{ fontSize: '1.25rem' }} />
        <BannerTitle>オフラインモード</BannerTitle>
      </BannerHeader>
      <BannerDescription>
        現在オフラインです。GPT-4oと履歴保存は利用できません。TinySwallowのみ使用可能です。
      </BannerDescription>
    </BannerContainer>
  );
};

export default OfflineBanner;

// バナー全体のコンテナ
const BannerContainer = styled(Box)(({ theme }) => ({
  backgroundColor: alpha(theme.palette.warning.light, 0.9),
  border: `1px solid ${theme.palette.warning.main}`,
  borderRadius: '8px',
  padding: theme.spacing(2), // Desktop: 16px
  marginBottom: theme.spacing(2),

  // モバイル: 8px パディング
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1),
  },
}));

// ヘッダー部分（アイコン + タイトル）
const BannerHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(0.5),
}));

// タイトル
const BannerTitle = styled('span')(({ theme }) => ({
  fontWeight: 600,
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.text.primary,
}));

// 説明文（モバイルで左端から開始）
const BannerDescription = styled('span')(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.text.secondary,
  display: 'block',
}));
