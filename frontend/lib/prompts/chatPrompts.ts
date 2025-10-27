/**
 * Chat機能用プロンプト生成
 */

export interface ChatContext {
  originalCode: string;
  improvedCode?: string;
  reviewResult?: string;
  language: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Chatプロンプトを生成
 */
export const generateChatPrompt = (
  userMessage: string,
  context: ChatContext,
  previousMessages: ChatMessage[] = []
): string => {
  // コンテキスト情報の構築
  const contextInfo = `
## コンテキスト情報

### オリジナルコード
\`\`\`${context.language}
${context.originalCode}
\`\`\`

${
  context.improvedCode
    ? `
### 改善コード
\`\`\`${context.language}
${context.improvedCode}
\`\`\`
`
    : ''
}

${
  context.reviewResult
    ? `
### 前回のレビュー結果
${context.reviewResult}
`
    : ''
}
`;

  // 会話履歴の構築（直近5件まで）
  const recentMessages = previousMessages.slice(-5);
  const conversationHistory =
    recentMessages.length > 0
      ? recentMessages
          .map(
            (msg) =>
              `${msg.role === 'user' ? 'ユーザー' : 'アシスタント'}: ${msg.content}`
          )
          .join('\n\n')
      : '';

  return `
${contextInfo}

${
  conversationHistory
    ? `## 会話履歴
${conversationHistory}
`
    : ''
}

## ユーザーからの質問
${userMessage}

## 回答指示
- 上記のコンテキストを踏まえて回答してください
- コードに関する質問の場合は、具体的なコード例を含めてください
- 日本語で回答してください
- Markdown形式で整形してください
`;
};

/**
 * コードスナップショット（「この時点に戻る」機能）
 */
export interface CodeSnapshot {
  messageId: string;
  timestamp: Date;
  originalCode: string;
  improvedCode: string;
  perspective?: string;
}

/**
 * コードスナップショットを復元
 */
export const restoreCodeSnapshot = (
  snapshot: CodeSnapshot,
  setOriginalCode: (code: string) => void,
  setImprovedCode: (code: string) => void
): void => {
  // コードをエディタに復元
  setOriginalCode(snapshot.originalCode);
  setImprovedCode(snapshot.improvedCode);

  // 該当メッセージまでスクロール
  const messageElement = document.getElementById(
    `message-${snapshot.messageId}`
  );
  messageElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

/**
 * Chat履歴のエクスポート
 */
export const exportChatHistory = (
  messages: ChatMessage[],
  context: ChatContext
): string => {
  const timestamp = new Date().toLocaleString('ja-JP');

  return `# コードレビュー履歴
エクスポート日時: ${timestamp}
言語: ${context.language}

## オリジナルコード
\`\`\`${context.language}
${context.originalCode}
\`\`\`

${
  context.improvedCode
    ? `## 改善コード
\`\`\`${context.language}
${context.improvedCode}
\`\`\`
`
    : ''
}

## 会話履歴
${messages
  .map(
    (msg) => `
### ${msg.role === 'user' ? 'ユーザー' : 'AI'}
${msg.content}
`
  )
  .join('\n')}
`;
};
