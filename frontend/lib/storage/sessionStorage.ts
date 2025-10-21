/**
 * SessionStorage管理ユーティリティ
 *
 * ゲストユーザーのチャットセッションをSessionStorageで管理
 * ブラウザを閉じると自動削除され、プライバシーが保護される
 */

// 既存のキー（詳細データ用）
const SESSION_STORAGE_KEY = 'tinyswallow_chat_session';

// 新規キー（会話履歴用 - シンプルなJSON配列）
const CONVERSATION_HISTORY_KEY = 'tinyswallow_conversation_history';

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
    };

    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch (error) {
    // Silent error handling
  }
};

/**
 * セッションを読み込み
 */
export const loadChatSession = (): ChatMessage[] | null => {
  try {
    const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!stored) {
      return null;
    }

    const session: ChatSession = JSON.parse(stored);
    return session.messages;
  } catch (error) {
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

/**
 * 会話履歴メッセージの型定義（シンプル版）
 */
export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * 会話履歴配列を保存
 */
export const saveConversationHistory = (
  messages: ConversationMessage[]
): void => {
  try {
    sessionStorage.setItem(CONVERSATION_HISTORY_KEY, JSON.stringify(messages));
  } catch (error) {
    // Silent error handling
  }
};

/**
 * 会話履歴配列を読み込み
 */
export const loadConversationHistory = (): ConversationMessage[] | null => {
  try {
    const stored = sessionStorage.getItem(CONVERSATION_HISTORY_KEY);
    if (!stored) {
      return null;
    }

    const history: ConversationMessage[] = JSON.parse(stored);
    return history;
  } catch (error) {
    return null;
  }
};

/**
 * 会話履歴に新しいメッセージを追加
 */
export const addToConversationHistory = (
  message: ConversationMessage
): void => {
  try {
    const history = loadConversationHistory() || [];
    history.push(message);
    saveConversationHistory(history);
  } catch (error) {
    // Silent error handling
  }
};

/**
 * 会話履歴をクリア
 */
export const clearConversationHistory = (): void => {
  try {
    sessionStorage.removeItem(CONVERSATION_HISTORY_KEY);
  } catch (error) {
    // Silent error handling
  }
};

/**
 * 会話履歴の存在確認
 */
export const hasConversationHistory = (): boolean => {
  try {
    return sessionStorage.getItem(CONVERSATION_HISTORY_KEY) !== null;
  } catch (error) {
    return false;
  }
};
