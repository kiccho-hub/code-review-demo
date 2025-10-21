/**
 * SessionStorage管理ユーティリティ
 *
 * ゲストユーザーのチャットセッションをSessionStorageで管理
 * ブラウザを閉じると自動削除され、プライバシーが保護される
 */

const SESSION_STORAGE_KEY = 'tinyswallow_chat_session';

// チャットメッセージの型定義
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelName: string;
}

// チャットセッションの型定義
export interface ChatSession {
  messages: ChatMessage[];
  lastUpdated: string;
}

/**
 * セッションを保存
 */
export const saveChatSession = (messages: ChatMessage[]): void => {
  try {
    const session: ChatSession = {
      messages,
      lastUpdated: new Date().toISOString(),
    };

    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    console.log('[SessionStorage] Chat session saved:', {
      messageCount: messages.length,
      lastUpdated: session.lastUpdated,
    });
  } catch (error) {
    console.error('[SessionStorage] Failed to save session:', error);
  }
};

/**
 * セッションを読み込み
 */
export const loadChatSession = (): ChatMessage[] | null => {
  try {
    const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!stored) {
      console.log('[SessionStorage] No saved session found');
      return null;
    }

    const session: ChatSession = JSON.parse(stored);
    console.log('[SessionStorage] Chat session loaded:', {
      messageCount: session.messages.length,
      lastUpdated: session.lastUpdated,
    });

    return session.messages;
  } catch (error) {
    console.error('[SessionStorage] Failed to parse session:', error);
    return null;
  }
};

/**
 * セッションをクリア
 */
export const clearChatSession = (): void => {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    console.log('[SessionStorage] Chat session cleared');
  } catch (error) {
    console.error('[SessionStorage] Failed to clear session:', error);
  }
};

/**
 * セッションの存在確認
 */
export const hasChatSession = (): boolean => {
  try {
    return sessionStorage.getItem(SESSION_STORAGE_KEY) !== null;
  } catch (error) {
    console.error('[SessionStorage] Failed to check session:', error);
    return false;
  }
};
