'use client';

import { createContext, type ReactNode, useCallback, useState } from 'react';
import Toast, { type ToastSeverity } from '@/components/ui/Toast';

interface ToastOptions {
  autoHideDuration?: number | null; // nullで自動非表示を無効化
}

interface ToastContextValue {
  showToast: (
    message: string,
    severity: ToastSeverity,
    options?: ToastOptions
  ) => void;
}

export const ToastContext = createContext<ToastContextValue | undefined>(
  undefined
);

interface ToastProviderProps {
  children: ReactNode;
}

/**
 * グローバルToast通知のContextProvider
 * アプリ全体でToast通知を表示するための状態管理
 */
export const ToastProvider = ({ children }: ToastProviderProps) => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<ToastSeverity>('info');
  const [autoHideDuration, setAutoHideDuration] = useState<number | null>(6000);

  // Toast通知を表示する関数（useCallbackでメモ化し、再レンダリング時の関数参照を安定化）
  const showToast = useCallback(
    (message: string, severity: ToastSeverity, options?: ToastOptions) => {
      setMessage(message);
      setSeverity(severity);
      setAutoHideDuration(
        options?.autoHideDuration !== undefined
          ? options.autoHideDuration
          : 6000
      );
      setOpen(true);
    },
    [] // setState関数は自動的にメモ化されているため、依存配列は空
  );

  // Toast通知を閉じる関数
  const handleClose = () => {
    setOpen(false);
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <Toast
        open={open}
        message={message}
        severity={severity}
        autoHideDuration={autoHideDuration}
        onClose={handleClose}
      />
    </ToastContext.Provider>
  );
};
