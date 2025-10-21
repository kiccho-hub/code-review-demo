/**
 * SessionStorage管理ユーティリティ
 *
 * ゲストユーザーのチャットセッションをSessionStorageで管理
 * ブラウザを閉じると自動削除され、プライバシーが保護される
 *
 * 注意: system roleを含む全メッセージを保存する
 */

import type { Message } from '@/types/message';

// SessionStorageキー
const SESSION_STORAGE_KEY = 'tinyswallow_chat_session';

/**
 * チャットセッションをSessionStorageに保存
 *
 * 注意: system roleのメッセージも含めて保存する
 */
export const saveChatSession = (messages: Message[]): void => {
  try {
    const sessionData = {
      messages, // system roleを含む全メッセージ
      timestamp: new Date().toISOString(),
    };

    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
  } catch (error) {
    console.error('Failed to save chat session:', error);
  }
};

/**
 * SessionStorageからチャットセッションを読み込み
 *
 * 注意: system roleを含む全メッセージを返す
 */
export const loadChatSession = (): Message[] | null => {
  try {
    const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!stored) return null;

    const sessionData = JSON.parse(stored);
    return sessionData.messages; // system roleを含む全メッセージを返す
  } catch (error) {
    console.error('Failed to load chat session:', error);
    return null;
  }
};

/**
 * セッションをクリア
 */
export const clearChatSession = (): void => {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (error) {
    // Silent error handling
  }
};

/**
 * セッションの存在確認
 */
export const hasChatSession = (): boolean => {
  try {
    return sessionStorage.getItem(SESSION_STORAGE_KEY) !== null;
  } catch (error) {
    return false;
  }
};
