/**
 * メッセージ型定義
 *
 * 会話履歴を管理するための型定義
 * system roleを含む全てのメッセージを統一的に管理する
 */

/**
 * メッセージ型
 * Phase 12: DBスキーマに合わせて単一のcodeフィールドに統合
 *
 * role:
 * - 'system': システムプロンプト（UIには表示しない）
 * - 'user': ユーザーメッセージ
 * - 'assistant': AIレスポンス
 */
export interface Message {
  id: string;
  role: 'system' | 'user' | 'assistant';
  content: string;
  code?: string; // user role: originalCode, assistant role: improvedCode
  timestamp?: string; // system roleには不要
  modelName?: string; // assistant roleのみ
  language?: string; // assistant roleのみ、languageステートをそのまま入れる
  review_perspective?: string; // assistant roleのみ、ChatUIからの質問ではNULL
  isAborted?: boolean; // 停止されたメッセージかどうか（Contextから除外、将来的にDB保存対象外）
}
