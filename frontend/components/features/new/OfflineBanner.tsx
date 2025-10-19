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
      icon={false}
      sx={{
        mb: 2,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'warning.main',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
        '& .MuiAlert-message': {
          width: '100%',
        },
      }}
    >
      {/* モバイル用: アイコンを上部に配置 */}
      <Box
        sx={{
          display: { xs: 'flex', sm: 'none' },
          mb: { xs: 1, sm: 0 },
          color: 'warning.main',
        }}
      >
        <WifiOffIcon />
      </Box>

      {/* デスクトップ用: アイコンを左に配置 */}
      <Box
        sx={{
          display: { xs: 'none', sm: 'flex' },
          mr: { xs: 0, sm: 1.5 },
          color: 'warning.main',
        }}
      >
        <WifiOffIcon />
      </Box>

      <Box sx={{ width: '100%' }}>
        <AlertTitle sx={{ fontWeight: 600 }}>オフラインモード</AlertTitle>
        <Box component="span" sx={{ fontSize: '0.875rem' }}>
          現在オフラインです。GPT-4oと履歴保存は利用できません。TinySwallowのみ使用可能です。
        </Box>
      </Box>
    </Alert>
  );
};
