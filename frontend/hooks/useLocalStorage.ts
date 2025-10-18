'use client';

/**
 * LocalStorage操作フック
 * 型安全なLocalStorage操作を提供
 */

import { useEffect, useState } from 'react';

export const useLocalStorage = <T>(key: string, initialValue: T) => {
  // 初期値の設定（クライアントサイドでのみ実行）
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error('LocalStorage read error:', error);
      return initialValue;
    }
  });

  // 値の保存
  const setValue = (value: T | ((val: T) => T)) => {
    try {
      // 関数が渡された場合は実行
      const valueToStore =
        value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);

      // LocalStorageに保存
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error('LocalStorage write error:', error);
    }
  };

  return [storedValue, setValue] as const;
};
