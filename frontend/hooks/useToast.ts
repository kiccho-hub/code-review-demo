import { useContext } from 'react';
import { ToastContext } from '@/contexts/ToastContext';

/**
 * Toast通知を使用するためのカスタムフック
 * ToastContextから showToast 関数を取得
 * @returns {showToast} Toast通知を表示する関数
 */
export const useToast = () => {
  const context = useContext(ToastContext);

  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }

  return context;
};
