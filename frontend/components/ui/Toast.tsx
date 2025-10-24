'use client';

import { Alert, type AlertColor, Snackbar } from '@mui/material';
import { LAYOUT_CONSTANTS } from '@/lib/constants';

export type ToastSeverity = AlertColor;

interface ToastProps {
  open: boolean;
  message: string;
  severity: ToastSeverity;
  autoHideDuration?: number | null;
  onClose: () => void;
}

/**
 * グローバルToast通知コンポーネント
 * Material-UI Snackbar + Alertを使用
 * Headerの下、チャットゾーンの右端に合わせて表示
 */
const Toast = ({
  open,
  message,
  severity,
  autoHideDuration = 5000,
  onClose,
}: ToastProps) => {
  return (
    <Snackbar
      open={open}
      autoHideDuration={autoHideDuration}
      onClose={onClose}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      sx={{
        marginTop: `${LAYOUT_CONSTANTS.HEADER_HEIGHT}px`,
        // チャットゾーンの右端パディングに合わせる
        marginRight: {
          xs: `${LAYOUT_CONSTANTS.CHAT_AREA_PADDING.xs}px`,
          sm: `${LAYOUT_CONSTANTS.CHAT_AREA_PADDING.sm}px`,
          md: `${LAYOUT_CONSTANTS.CHAT_AREA_PADDING.md}px`,
        },
      }}
    >
      <Alert onClose={onClose} severity={severity} sx={{ width: '100%' }}>
        {message}
      </Alert>
    </Snackbar>
  );
};

export default Toast;
