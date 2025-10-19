'use client';

import { Alert, AlertTitle, Box } from '@mui/material';
import WifiOffIcon from '@mui/icons-material/WifiOff';

/**
 * オフライン状態を通知するバナーコンポーネント
 *
 * オフライン時の機能制限を明示的にユーザーに通知：
 * - GPT-4oが利用不可
 * - 履歴保存が利用不可
 * - TinySwallowのみ利用可能
 */
export const OfflineBanner = () => {
  return (
    <Alert
      severity="warning"
      icon={<WifiOffIcon />}
      sx={{
        mb: 2,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'warning.main',
      }}
    >
      <AlertTitle sx={{ fontWeight: 600, margin: 0 }}>
        オフラインモード
      </AlertTitle>
      <Box component="span" sx={{ fontSize: '0.875rem', display: 'block', mt: 0.5 }}>
        現在オフラインです。GPT-4oと履歴保存は利用できません。TinySwallowのみ使用可能です。
      </Box>
    </Alert>
  );
};
