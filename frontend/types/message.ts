/**
 * メッセージ型定義
 *
 * 会話履歴を管理するための型定義
 * system roleを含む全てのメッセージを統一的に管理する
 */

/**
 * メッセージ型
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
  originalCode: string; // レビュー対象のコード（userの場合は入力コード、assistantの場合は同じ）
  improvedCode: string; // 改善後のコード（userの場合は空文字、assistantの場合はAIが生成したコード）
  timestamp?: string; // system roleには不要
  modelName?: string; // assistant roleのみ
  language?: string; // assistant roleのみ、languageステートをそのまま入れる
  review_perspective?: string; // assistant roleのみ、ChatUIからの質問ではNULL
  isAborted?: boolean; // 停止されたメッセージかどうか（Contextから除外、将来的にDB保存対象外）
}
