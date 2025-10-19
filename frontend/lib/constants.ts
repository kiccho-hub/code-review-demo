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
 * コード入力の文字数制限
 * 仕様書準拠: ゲスト 1〜1,000文字、ログインユーザー 1〜20,000文字
 */
export const CODE_LENGTH_LIMITS = {
  MIN: 1,
  MAX_GUEST: 1000, // ゲストユーザー
  MAX_AUTHENTICATED: 20000, // ログインユーザー
} as const;

// ==================== ストレージキー定義 ====================

/**
 * ブラウザストレージのキー名
 * SessionStorage, IndexedDB等で使用
 */
export const STORAGE_KEYS = {
  SESSION: {
    GUEST_CODE: 'guest_code_input',
    GUEST_MESSAGES: 'guest_messages',
  },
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
  CODE_TOO_SHORT: `コードは${CODE_LENGTH_LIMITS.MIN}文字以上で入力してください`,
  CODE_TOO_LONG_GUEST: `コードは${CODE_LENGTH_LIMITS.MAX_GUEST}文字以内で入力してください`,
  CODE_TOO_LONG_AUTH: `コードは${CODE_LENGTH_LIMITS.MAX_AUTHENTICATED}文字以内で入力してください`,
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
