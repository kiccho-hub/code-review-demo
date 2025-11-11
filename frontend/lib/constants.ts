// フロントエンド全体で使用する定数定義

// ==================== LLMモデル定義 ====================

/**
 * LLMモデル名の定数
 * 仕様書（CLAUDE.md）に従い、モデル名を統一
 */
export const MODEL_NAMES = {
  TINYSWALLOW: 'TinySwallow-1.5B',
  GPT4O: 'GPT-4o',
} as const;

/**
 * モデル名の型定義
 */
export type ModelName = (typeof MODEL_NAMES)[keyof typeof MODEL_NAMES];

/**
 * バックエンド用のモデル名定数
 * フロントエンドとバックエンドでモデル名の表記が異なるため、マッピングを定義
 */
export const BACKEND_MODEL_NAMES = {
  TINYSWALLOW: 'tinyswallow',
  GPT4O: 'gpt-4o',
} as const;

/**
 * バックエンド用モデル名の型定義
 */
export type BackendModelName =
  (typeof BACKEND_MODEL_NAMES)[keyof typeof BACKEND_MODEL_NAMES];

/**
 * フロントエンド→バックエンドのモデル名変換マッピング
 */
export const FRONTEND_TO_BACKEND_MODEL: Record<ModelName, BackendModelName> = {
  [MODEL_NAMES.TINYSWALLOW]: BACKEND_MODEL_NAMES.TINYSWALLOW,
  [MODEL_NAMES.GPT4O]: BACKEND_MODEL_NAMES.GPT4O,
};

/**
 * バックエンド→フロントエンドのモデル名変換マッピング
 */
export const BACKEND_TO_FRONTEND_MODEL: Record<BackendModelName, ModelName> = {
  [BACKEND_MODEL_NAMES.TINYSWALLOW]: MODEL_NAMES.TINYSWALLOW,
  [BACKEND_MODEL_NAMES.GPT4O]: MODEL_NAMES.GPT4O,
};

/**
 * モデル選択肢の配列
 * UIコンポーネント（ModelSelector等）で使用
 */
export const AVAILABLE_MODELS = [
  { value: MODEL_NAMES.TINYSWALLOW, label: 'TinySwallow-1.5B' },
  { value: MODEL_NAMES.GPT4O, label: 'GPT-4o' },
] as const;

// ==================== ページルート定義 ====================

/**
 * ページルートの定数
 * Link, router.push, redirect等で使用
 */
export const ROUTES = {
  // Public routes
  HOME: '/',
  LOGIN: '/login',

  // Main routes
  NEW: '/new',
  HISTORY: '/history',
  HISTORY_DETAIL: (id: string) => `/history/${id}`,
  SETTINGS: '/settings',

  // Settings sections (hash navigation)
  SETTINGS_PROFILE: '/settings#profile',
  SETTINGS_API_KEYS: '/settings#api-keys',
  SETTINGS_PREFERENCES: '/settings#preferences',
  SETTINGS_SECURITY: '/settings#security',
} as const;

// ==================== APIエンドポイント定義 ====================

/**
 * APIエンドポイントの定数
 * fetch, axios等でAPI呼び出し時に使用
 */
export const API_ENDPOINTS = {
  AUTH: {
    SIGNIN: '/api/auth/signin',
    SIGNOUT: '/api/auth/signout',
    SESSION: '/api/auth/session',
  },
  USERS: {
    ME: '/api/users/me',
    UPDATE_API_KEY: '/api/users/api-key',
  },
  REVIEWS: {
    CREATE: '/api/reviews',
    LIST: '/api/reviews',
    DETAIL: (id: string) => `/api/reviews/${id}`,
  },
  SESSIONS: {
    LIST: '/api/sessions',
    DETAIL: (id: string) => `/api/sessions/${id}`,
  },
} as const;

// ==================== 文字数制限 ====================

/**
 * 文字数制限
 *
 * INPUT_LIMITS: 入力フォームで1回に入力できる最大文字数
 * PROMPT_LIMITS: システムプロンプト + 会話履歴全体 + 新しい入力の合計文字数
 */
export const CHARACTER_LIMITS = {
  INPUT: {
    GUEST: 20000, // ゲストユーザーの入力制限（全ユーザー共通: 1〜20,000文字）
    AUTHENTICATED: 20000, // ログインユーザーの入力制限（全ユーザー共通: 1〜20,000文字）
  },
  PROMPT_TOTAL: {
    GUEST: 20000, // ゲストユーザーのプロンプト総量制限
    AUTHENTICATED: 50000, // ログインユーザーのプロンプト総量制限
  },
} as const;

/**
 * @deprecated Use CHARACTER_LIMITS instead
 * 後方互換性のために残す（Phase 11以降で削除予定）
 */
export const CODE_LENGTH_LIMITS = {
  MIN: 1,
  MAX_GUEST: CHARACTER_LIMITS.INPUT.GUEST,
  MAX_AUTHENTICATED: CHARACTER_LIMITS.INPUT.AUTHENTICATED,
} as const;

// ==================== ストレージキー定義 ====================

/**
 * ブラウザストレージのキー名
 * IndexedDB等で使用
 */
export const STORAGE_KEYS = {
  // SESSION: {}, // SessionStorageは使用しない（全ユーザーメモリのみ）
  INDEXED_DB: {
    DB_NAME: 'code_review_app',
    STORE_SESSIONS: 'sessions',
    STORE_MESSAGES: 'messages',
  },
} as const;

// ==================== タイムアウト設定 ====================

/**
 * タイムアウト設定（ミリ秒）
 */
export const TIMEOUTS = {
  API_REQUEST: 30000, // 30秒
  STREAMING: 120000, // 2分
} as const;

// ==================== バリデーションメッセージ ====================

/**
 * バリデーションエラーメッセージ
 * フォームバリデーション、エラー表示で使用
 */
export const VALIDATION_MESSAGES = {
  CODE_REQUIRED: 'コードを入力してください',
  CODE_TOO_SHORT: `コードは1文字以上で入力してください`,
  CODE_TOO_LONG_GUEST: `コードは${CHARACTER_LIMITS.INPUT.GUEST.toLocaleString()}文字以内で入力してください`,
  CODE_TOO_LONG_AUTH: `コードは${CHARACTER_LIMITS.INPUT.AUTHENTICATED.toLocaleString()}文字以内で入力してください`,
  API_KEY_REQUIRED: 'APIキーを入力してください',
  API_KEY_INVALID:
    'APIキーの形式が正しくありません（sk-で始まる必要があります）',
} as const;

// ==================== レイアウト定数 ====================

/**
 * レイアウト定数
 * Header、Sidebar、コンテンツエリア、Toast等で共有する値
 */
export const LAYOUT_CONSTANTS = {
  HEADER_HEIGHT: 64, // Headerの高さ（px）
  SIDEBAR_WIDTH: 280, // Sidebarの幅（px）
  CHAT_AREA_PADDING: {
    xs: 8, // モバイル: 8px（左右パディング）
    sm: 24, // タブレット: 24px（左右パディング）
    md: 24, // デスクトップ: 24px（左右パディング）
  },
} as const;

// ==================== UIテキスト定義 ====================

/**
 * UI表示テキスト
 * ボタンラベル、プレースホルダー等で使用
 */
export const UI_TEXT = {
  BUTTONS: {
    SUBMIT_REVIEW: 'レビュー開始',
    LOGIN_WITH_GOOGLE: 'Googleでログイン',
    LOGOUT: 'ログアウト',
    SAVE: '保存',
    CANCEL: 'キャンセル',
    DELETE: '削除',
  },
  PLACEHOLDERS: {
    CODE_INPUT: 'レビューしたいコードを入力してください...',
    API_KEY_INPUT: 'sk-...',
  },
} as const;

// ==================== タイトル・検索クエリ制限 ====================

/**
 * タイトル・検索クエリの最大文字数
 * フロントエンドの入力制限とバックエンドのバリデーションで使用
 */
export const TITLE_MAX_LENGTH = 50;

/**
 * バックエンドのタイトル最大許容値（参考）
 * データベースのVARCHAR(200)制限
 */
export const TITLE_MAX_LENGTH_BACKEND = 200;

// ==================== プログラミング言語選択肢 ====================

/**
 * プログラミング言語選択肢
 * ReviewControlsとSearchFilterBarで共通使用
 *
 * ReviewControls: コードレビュー時の言語選択（「未選択」が選択可能）
 * SearchFilterBar: 履歴フィルタリング時の言語選択（「すべて」でフィルタ解除）
 */
export const LANGUAGE_OPTIONS = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'cpp', label: 'C++' },
  { value: 'csharp', label: 'C#' },
  { value: 'php', label: 'PHP' },
  { value: 'ruby', label: 'Ruby' },
] as const;
