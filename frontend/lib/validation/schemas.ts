/**
 * Zodバリデーションスキーマ定義
 *
 * フロントエンドのフォーム入力とAPIリクエストのバリデーションに使用します。
 * ユーザー体験を向上させるため、早期にエラーを検出して表示します。
 *
 * 重要: バックエンドでも同様のバリデーションを実施します（二重検証）
 */

import { z } from 'zod';

/**
 * プログラミング言語のホワイトリスト
 *
 * サポートする言語のみを許可し、不正な値を防ぎます。
 */
const SUPPORTED_LANGUAGES = [
  'python',
  'javascript',
  'typescript',
  'java',
  'go',
  'rust',
  'cpp',
  'csharp',
  'php',
  'ruby',
  'swift',
  'kotlin',
] as const;

/**
 * モデル名のホワイトリスト
 */
const SUPPORTED_MODELS = ['tinyswallow', 'gpt-4o'] as const;

/**
 * レビュースタイルのホワイトリスト
 */
const REVIEW_STYLES = ['review', 'explain'] as const;

/**
 * コードレビューリクエストのバリデーションスキーマ
 *
 * 機能仕様書の要件:
 * - ゲストユーザー: 1〜1,000文字
 * - ログインユーザー: 1〜20,000文字
 */
export const CodeReviewRequestSchema = z.object({
  // レビュー対象コード
  code: z
    .string()
    .min(1, 'コードを入力してください')
    .max(20000, 'コードは20,000文字以内で入力してください')
    .refine(
      (val) => val.trim().length > 0,
      'コードは空白のみで構成することはできません'
    ),

  // プログラミング言語（オプション、自動判定も可能）
  language: z.enum(SUPPORTED_LANGUAGES).optional(),

  // 使用モデル
  modelName: z.enum(SUPPORTED_MODELS).default('tinyswallow'),

  // レビュースタイル
  style: z.enum(REVIEW_STYLES).default('review'),
});

/**
 * ゲストユーザー用のコードレビューリクエストスキーマ
 *
 * 文字数制限が1,000文字に制限されます。
 */
export const GuestCodeReviewRequestSchema = CodeReviewRequestSchema.extend({
  code: z
    .string()
    .min(1, 'コードを入力してください')
    .max(
      1000,
      'コードは1,000文字以内で入力してください（ログインすると20,000文字まで可能）'
    )
    .refine(
      (val) => val.trim().length > 0,
      'コードは空白のみで構成することはできません'
    ),

  // ゲストはTinySwallowのみ使用可能
  modelName: z.literal('tinyswallow'),
});

/**
 * OpenAI APIキー登録のバリデーションスキーマ
 *
 * APIキーのフォーマット:
 * - sk-proj- で始まる（新しいフォーマット）
 * - sk- で始まる（レガシーフォーマット）
 * - 合計48文字以上の英数字
 */
export const ApiKeySchema = z.object({
  apiKey: z
    .string()
    .min(1, 'APIキーを入力してください')
    .regex(
      /^sk-[a-zA-Z0-9]{48,}$/,
      'APIキーの形式が正しくありません（sk-で始まる48文字以上の英数字）'
    ),
});

/**
 * ユーザープロフィール更新のバリデーションスキーマ
 */
export const ProfileUpdateSchema = z.object({
  name: z
    .string()
    .min(1, '名前を入力してください')
    .max(255, '名前は255文字以内で入力してください'),

  email: z.string().email('有効なメールアドレスを入力してください'),
});

/**
 * セッション検索・フィルタのバリデーションスキーマ
 */
export const SessionFilterSchema = z.object({
  // 検索キーワード（タイトル部分一致）
  query: z
    .string()
    .max(100, '検索キーワードは100文字以内で入力してください')
    .optional(),

  // 言語フィルター
  language: z.enum(SUPPORTED_LANGUAGES).optional(),

  // モデルフィルター
  modelName: z.enum(SUPPORTED_MODELS).optional(),

  // 日付範囲フィルター
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),

  // ページネーション
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
});

/**
 * 型エクスポート（TypeScriptで使用）
 */
export type CodeReviewRequest = z.infer<typeof CodeReviewRequestSchema>;
export type GuestCodeReviewRequest = z.infer<
  typeof GuestCodeReviewRequestSchema
>;
export type ApiKeyInput = z.infer<typeof ApiKeySchema>;
export type ProfileUpdate = z.infer<typeof ProfileUpdateSchema>;
export type SessionFilter = z.infer<typeof SessionFilterSchema>;
