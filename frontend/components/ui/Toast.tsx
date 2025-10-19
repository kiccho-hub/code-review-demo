'use client';

import { Snackbar, Alert, type AlertColor } from '@mui/material';

export type ToastSeverity = AlertColor;

interface ToastProps {
  open: boolean;
  message: string;
  severity: ToastSeverity;
  onClose: () => void;
}

/**
 * グローバルToast通知コンポーネント
 * Material-UI Snackbar + Alertを使用
 * 画面上部中央に5秒間表示
 */
const Toast = ({ open, message, severity, onClose }: ToastProps) => {
  return (
    <Snackbar
      open={open}
      autoHideDuration={5000}
      onClose={onClose}
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
    >
      <Alert onClose={onClose} severity={severity} sx={{ width: '100%' }}>
        {message}
      </Alert>
    </Snackbar>
  );
};

export default Toast;
