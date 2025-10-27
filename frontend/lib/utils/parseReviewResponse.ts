/**
 * レビューレスポンスパース処理
 * CONTENT_START〜CONTENT_END と CODE_START〜CODE_END を分離
 */

export interface ParsedReviewResponse {
  content: string; // レビュー本文（CODEブロック除外済み）
  improvedCode: string; // 改善されたコード
}

/**
 * レビューレスポンスからCONTENTとCODEを抽出
 *
 * @param fullResponse - AIの完全なレスポンス
 * @returns パース済みのレスポンス
 */
export const parseReviewResponse = (
  fullResponse: string
): ParsedReviewResponse => {
  // CONTENT部分を抽出（CONTENT_START〜CONTENT_END）
  const contentMatch = fullResponse.match(
    /###\s*CONTENT_START\s*###([\s\S]*?)###\s*CONTENT_END\s*###/
  );

  // CODE部分を抽出（CODE_START〜CODE_END）
  const codeMatch = fullResponse.match(
    /###\s*CODE_START\s*###([\s\S]*?)###\s*CODE_END\s*###/
  );

  // マッチしない場合は元のレスポンスをそのまま使用
  const content = contentMatch ? contentMatch[1].trim() : fullResponse;
  const improvedCode = codeMatch ? codeMatch[1].trim() : '';

  return {
    content,
    improvedCode,
  };
};
