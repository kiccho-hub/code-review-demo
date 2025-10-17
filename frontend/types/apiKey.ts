/**
 * APIキー管理の型定義
 */

/**
 * APIキー登録状態レスポンス
 */
export interface ApiKeyStatusResponse {
  is_registered: boolean;
  masked_key?: string;
}

/**
 * APIキー検証結果レスポンス
 */
export interface ApiKeyValidationResponse {
  is_valid: boolean;
  error?: string;
}
