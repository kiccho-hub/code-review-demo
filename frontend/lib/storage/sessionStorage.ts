/**
 * SessionStorage管理ユーティリティ
 *
 * ゲストユーザーのチャットセッションをSessionStorageで管理
 * ブラウザを閉じると自動削除され、プライバシーが保護される
 */

const SESSION_STORAGE_KEY = 'tinyswallow_chat_session';

// チャットメッセージの型定義（保存用）
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string; // ISO文字列形式で保存
  modelName?: string;
}

// チャットセッションの型定義
export interface ChatSession {
  messages: ChatMessage[];
  lastUpdated: string;
}

/**
 * Message型からChatMessage型への変換
 */
const convertToChatMessage = (message: {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string | Date;
  modelName?: string;
}): ChatMessage => {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    timestamp:
      typeof message.timestamp === 'string'
        ? message.timestamp
        : message.timestamp.toISOString(),
    modelName: message.modelName,
  };
};

/**
 * セッションを保存
 */
export const saveChatSession = (
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string | Date;
    modelName?: string;
  }>
): void => {
  try {
    const chatMessages: ChatMessage[] = messages.map(convertToChatMessage);
    const session: ChatSession = {
      messages: chatMessages,
      lastUpdated: new Date().toISOString(),
    };

    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    console.log('[SessionStorage] ✅ Chat session saved:', {
      messageCount: messages.length,
      lastMessage: messages[messages.length - 1]?.content.substring(0, 50),
      lastUpdated: session.lastUpdated,
    });
  } catch (error) {
    console.error('[SessionStorage] ❌ Failed to save session:', error);
  }
};

/**
 * セッションを読み込み
 */
export const loadChatSession = (): ChatMessage[] | null => {
  try {
    const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!stored) {
      console.log('[SessionStorage] ℹ️ No saved session found');
      return null;
    }

    const session: ChatSession = JSON.parse(stored);
    console.log('[SessionStorage] ✅ Chat session loaded:', {
      messageCount: session.messages.length,
      lastUpdated: session.lastUpdated,
      firstMessage: session.messages[0]?.content.substring(0, 50),
    });

    return session.messages;
  } catch (error) {
    console.error('[SessionStorage] ❌ Failed to parse session:', error);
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
    const exists = sessionStorage.getItem(SESSION_STORAGE_KEY) !== null;
    console.log('[SessionStorage] Session exists:', exists);
    return exists;
  } catch (error) {
    console.error('[SessionStorage] ❌ Failed to check session:', error);
    return false;
  }
};
