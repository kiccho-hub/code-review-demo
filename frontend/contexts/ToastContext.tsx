'use client';

import { createContext, useState, type ReactNode } from 'react';
import Toast, { type ToastSeverity } from '@/components/ui/Toast';

interface ToastContextValue {
  showToast: (message: string, severity: ToastSeverity) => void;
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

  // Toast通知を表示する関数
  const showToast = (message: string, severity: ToastSeverity) => {
    setMessage(message);
    setSeverity(severity);
    setOpen(true);
  };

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
        onClose={handleClose}
      />
    </ToastContext.Provider>
  );
};
