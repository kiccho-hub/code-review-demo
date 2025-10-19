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
 * Headerの下、右上に5秒間表示
 */
const Toast = ({ open, message, severity, onClose }: ToastProps) => {
  return (
    <Snackbar
      open={open}
      autoHideDuration={5000}
      onClose={onClose}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      sx={{
        marginTop: '64px', // Headerの高さ分の上部余白
        marginRight: '16px', // 右端から少し離す
      }}
    >
      <Alert onClose={onClose} severity={severity} sx={{ width: '100%' }}>
        {message}
      </Alert>
    </Snackbar>
  );
};

export default Toast;
