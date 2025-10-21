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
    console.log('[SessionStorage] 💬 Conversation history saved:', {
      messageCount: messages.length,
      preview: messages.slice(-2), // 最新2件をプレビュー
    });
  } catch (error) {
    console.error(
      '[SessionStorage] ❌ Failed to save conversation history:',
      error
    );
  }
};

/**
 * 会話履歴配列を読み込み
 */
export const loadConversationHistory = (): ConversationMessage[] | null => {
  try {
    const stored = sessionStorage.getItem(CONVERSATION_HISTORY_KEY);
    if (!stored) {
      console.log('[SessionStorage] ℹ️ No conversation history found');
      return null;
    }

    const history: ConversationMessage[] = JSON.parse(stored);
    console.log('[SessionStorage] 💬 Conversation history loaded:', {
      messageCount: history.length,
      preview: history.slice(-2), // 最新2件をプレビュー
    });

    return history;
  } catch (error) {
    console.error(
      '[SessionStorage] ❌ Failed to parse conversation history:',
      error
    );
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
    // 既存の履歴を取得（なければ空配列）
    const history = loadConversationHistory() || [];

    // 新しいメッセージを配列の末尾に追加
    history.push(message);

    // 保存
    saveConversationHistory(history);

    console.log('[SessionStorage] ➕ Message added to history:', {
      role: message.role,
      contentPreview: message.content.substring(0, 50) + '...',
      totalMessages: history.length,
    });
  } catch (error) {
    console.error(
      '[SessionStorage] ❌ Failed to add message to history:',
      error
    );
  }
};

/**
 * 会話履歴をクリア
 */
export const clearConversationHistory = (): void => {
  try {
    sessionStorage.removeItem(CONVERSATION_HISTORY_KEY);
    console.log('[SessionStorage] 🗑️ Conversation history cleared');
  } catch (error) {
    console.error(
      '[SessionStorage] ❌ Failed to clear conversation history:',
      error
    );
  }
};

/**
 * 会話履歴の存在確認
 */
export const hasConversationHistory = (): boolean => {
  try {
    const exists = sessionStorage.getItem(CONVERSATION_HISTORY_KEY) !== null;
    console.log('[SessionStorage] Conversation history exists:', exists);
    return exists;
  } catch (error) {
    console.error(
      '[SessionStorage] ❌ Failed to check conversation history:',
      error
    );
    return false;
  }
};
