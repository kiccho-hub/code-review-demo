# 実装ガイド

## 📋 目次

- [概要](#概要)
- [開発原則](#開発原則)
- [コード品質管理](#コード品質管理)
- [ページ構成](#ページ構成)
- [モノレポディレクトリ構成](#モノレポディレクトリ構成)
- [フロントエンド開発](#フロントエンド開発)
- [バックエンド開発](#バックエンド開発)
- [セキュリティライブラリ](#セキュリティライブラリ)
- [データベース開発](#データベース開発)
- [インフラストラクチャ](#インフラストラクチャ)
- [認証・セキュリティ実装](#認証セキュリティ実装)
- [開発環境セットアップ](#開発環境セットアップ)
- [テスト戦略](#テスト戦略)
- [デプロイ戦略](#デプロイ戦略)

---

## 🎯 概要

AIコードレビューアプリケーションのMVP実装ガイド。**シンプルで保守しやすい実装**を最優先とします。

## 🏗 開発原則

### MVP開発方針
- ✅ シンプルで直感的な実装
- ✅ 仕様書に忠実な実装
- ✅ エラーハンドリングの徹底
- ❌ 過度な抽象化・最適化
- ❌ 仕様書にない機能追加

### コーディング規約

#### コメント記載ルール

**TypeScript/JavaScript:**
- **関数レベル**: JSDoc形式で記載（パラメータ、戻り値、説明）
- **インラインコメント**: 複雑なロジックや重要な処理のみ
- **不要なコメント**: 自明な処理、冗長な説明、参照元の説明は削除

```typescript
/**
 * コードレビューを生成
 * @param code レビュー対象のコード
 * @param language プログラミング言語
 * @returns レビュー結果
 */
const generateReview = async (code: string, language: string): Promise<string> => {
  // 複雑なロジックのみコメント
  const tokens = code.length * 1.5; // トークン数の概算（文字数の1.5倍）

  return await callAPI(code, language);
};
```

**Python:**
- **関数レベル**: docstring形式で記載
- **インラインコメント**: 複雑なロジックのみ

```python
async def generate_review(code: str, language: str) -> str:
    """
    コードレビューを生成

    Args:
        code: レビュー対象のコード
        language: プログラミング言語

    Returns:
        str: レビュー結果
    """
    tokens = len(code) * 1.5  # トークン数の概算
    return await call_api(code, language)
```

### データ型定義

```typescript
// TypeScript/JavaScript
// 文字数制限定数（lib/constants.tsで一元管理）
export const CHARACTER_LIMITS = {
  INPUT: {
    GUEST: 1000,         // ゲストユーザーの入力制限
    AUTHENTICATED: 10000, // ログインユーザーの入力制限
  },
  PROMPT_TOTAL: {
    GUEST: 20000,        // ゲストユーザーのプロンプト総量制限
    AUTHENTICATED: 50000, // ログインユーザーのプロンプト総量制限
  },
} as const;

interface ReviewResponse {
  reviewText: string;
  modelName: string;
  tokensUsed: number;
}
```

```python
# Python
from pydantic import BaseModel, Field

class CodeReviewRequest(BaseModel):
    """コードレビューリクエスト"""
    code: str = Field(..., min_length=1, max_length=1000)
    model_name: str = Field(default="tinyswallow")
```

---

## 🔍 コード品質管理

### JavaScript/TypeScript（Biome推奨）

2025年現在、**Biome**がESLint+Prettierの統合代替として推奨されています。Rustベースで25倍高速。

```json
// biome.json
{
  "$schema": "https://biomejs.dev/schemas/1.9.4/schema.json",
  "files": {
    "ignore": ["**/node_modules", "**/.next", "**/dist"]
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "complexity": {
        "noExcessiveCognitiveComplexity": "error"
      },
      "security": {
        "noDangerouslySetInnerHtml": "error"
      }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "single",
      "trailingCommas": "es5"
    }
  }
}
```

```json
// package.json
{
  "scripts": {
    "lint": "biome check --write",
    "format": "biome format --write",
    "check": "biome check"
  },
  "devDependencies": {
    "@biomejs/biome": "1.9.4"
  }
}
```

### Python（Ruff推奨）

**Ruff**はBlack+isort+flake8を統合した高速リンター/フォーマッター。

```toml
# pyproject.toml
[tool.ruff]
target-version = "py311"
line-length = 88
select = [
  "E",   # pycodestyle errors
  "W",   # pycodestyle warnings
  "F",   # pyflakes
  "I",   # isort
  "B",   # flake8-bugbear
  "S",   # flake8-bandit (security)
  "UP",  # pyupgrade
]
ignore = ["E501"]  # line too long

[tool.ruff.format]
quote-style = "double"
indent-style = "space"

[tool.ruff.lint.isort]
known-first-party = ["app"]
```

```bash
# インストール
pip install ruff

# 使用方法
ruff check --fix  # リント＋自動修正
ruff format       # フォーマット
```

### VSCode設定

```json
// .vscode/settings.json
{
  "editor.defaultFormatter": "biomejs.biome",
  "[python]": {
    "editor.defaultFormatter": "charliermarsh.ruff"
  },
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "quickfix.biome": "explicit",
    "source.organizeImports": "explicit"
  },
  "biome.enabled": true,
  "ruff.enable": true
}
```

---

## エクスポート/インポート規約

**原則**: コンポーネントはデフォルトエクスポート、Interface/型/定数は名前付きエクスポート

### 1. エクスポート方式

**コンポーネント（Reactコンポーネント）**:
```typescript
// ✅ 正しい（デフォルトエクスポート）
const ApiKeyBanner = () => {
  return <div>...</div>;
};

export default ApiKeyBanner;

// ❌ 間違い（名前付きエクスポート）
export const ApiKeyBanner = () => {
  return <div>...</div>;
};
```

**Interface、型、定数、ユーティリティ関数**:
```typescript
// ✅ 正しい（名前付きエクスポート）
export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export const MAX_LENGTH = 1000;

export const formatDate = (date: Date) => {
  return date.toISOString();
};
```

### 2. index.ts での再エクスポート

**デフォルトエクスポートの再エクスポート**:
```typescript
// components/features/new/banner/index.ts
export { default as ApiKeyBanner } from './ApiKeyBanner';
export { default as OfflineBanner } from './OfflineBanner';
```

**名前付きエクスポートの再エクスポート**:
```typescript
// components/features/new/chat/index.ts
export { default as ChatMessages } from './ChatMessages';
export { default as ReviewResult } from './ReviewResult';
export type { Message } from './ChatMessages'; // 型の再エクスポート
```

### 3. インポート方式

**index.ts 経由でのインポート（推奨）**:
```typescript
// ✅ 推奨（簡潔）
import { ApiKeyBanner, OfflineBanner } from '@/components/features/new/banner';
import { ChatMessages, ReviewResult } from '@/components/features/new/chat';
import type { Message } from '@/components/features/new/chat';

// ⚠️ 可能だが冗長
import ApiKeyBanner from '@/components/features/new/banner/ApiKeyBanner';
```

**同じディレクトリ内でのインポート**:
```typescript
// components/features/new/input/InputArea.tsx
import CodeInput from './CodeInput'; // 同じディレクトリの直接インポート
import { ModelSelector } from '../model'; // 別サブディレクトリのindex.ts経由
```

### 4. 命名規則

- **コンポーネントファイル名**: PascalCase（例: `ApiKeyBanner.tsx`, `ModelSelector.tsx`）
- **コンポーネント名**: ファイル名と同一（例: `const ApiKeyBanner = () => {}`）
- **index.ts**: 各サブディレクトリに必ず配置し、外部からのインポートを簡潔化

### 5. 禁止事項

- ❌ コンポーネントを名前付きエクスポート（`export const`）しない
- ❌ Interface/型をデフォルトエクスポートしない
- ❌ 1つのファイルに複数のデフォルトエクスポート（不可能だが念のため）
- ❌ index.ts をスキップした直接ファイルパスインポート（同じディレクトリ内を除き推奨されない）

---

## 📄 ページ構成

機能仕様書に基づく適切なページ分割：

### メインページ

```
/new                 # 新規コードレビューページ（メイン）
/history/[id]        # 過去のレビュー詳細ページ
```

**重要**: `/new`と`/history/[id]`は**同じUIを使用**（履歴があるかないかの違いのみ）

### 履歴管理

```
/history             # 履歴一覧ページ
                     # - 最新の履歴から20個ずつ表示
                     # - ページネーションで過去の履歴を確認可能
```

### サイドバー（Claude.aiスタイル）

- 開閉可能な左サイドバー
  - 履歴の上位10件を表示
  - プロフィールページへのリンク
  - ログイン状態でのみ表示

### 公開ページ（未認証でアクセス可能）

```
/login               # ログインページ
```

### 認証必須ページ

```
/settings            # 設定ページ（APIキー管理、プロフィール）
```

### ページ構成の根拠

1. **メイン機能は/newに配置**: 新規レビューと過去のレビューで同じUIを再利用
2. **履歴は/historyに統一**: レビュー関連のページを論理的にグループ化
3. **サイドバーで履歴の上位10件を表示**: Claude.aiのようなUXを提供

---

## 📁 プロジェクトディレクトリ構成（詳細版）

### プロジェクトルート構成

```
code-review-demo/
├── frontend/            # Next.js 15 フロントエンド
├── backend/             # FastAPI バックエンド
├── docs/                # 仕様書・ドキュメント
├── mockups/             # HTMLモックアップ
├── .claude/             # Claude Code設定
│   └── agents/          # 開発エージェント設定
├── docker-compose.yml   # ローカル開発環境（PostgreSQL）
├── TASKS.md             # タスク管理
├── CLAUDE.md            # プロジェクト指示書
└── README.md            # プロジェクト概要
```

### フロントエンド詳細構成（frontend/）

```
frontend/
├── app/                          # Next.js 15 App Router
│   ├── page.tsx                  # ルートページ（/new へリダイレクト）
│   ├── layout.tsx                # ルートレイアウト（Providers適用）
│   ├── providers.tsx             # 全Provider集約（SessionProvider, ThemeProvider等）
│   ├── icon.tsx                  # ファビコン
│   │
│   ├── api/                      # API Routes
│   │   └── backend-proxy/        # バックエンドプロキシ
│   │       └── [...path]/
│   │           └── route.ts      # 動的プロキシルート
│   │
│   ├── login/                    # ログインページ
│   │   └── page.tsx              # Google OAuth ログイン画面
│   │
│   ├── new/                      # 新規レビューページ（メイン機能）
│   │   └── page.tsx              # Server Component（認証チェック、初期値設定）
│   │
│   ├── history/                  # 履歴ページグループ
│   │   ├── page.tsx              # 履歴一覧（Server Component）
│   │   ├── HistoryPageClient.tsx # Client Component（インタラクション）
│   │   └── [id]/                 # 履歴詳細
│   │       └── page.tsx          # Server Component（過去メッセージ取得）
│   │
│   └── settings/                 # 設定ページ
│       └── page.tsx              # Server Component（ユーザー情報取得）
│
├── components/                   # React コンポーネント
│   ├── features/                 # 機能別コンポーネント（ページ単位で整理）
│   │   ├── new/                  # /new ページ専用
│   │   │   ├── ApiKeyBanner.tsx           # APIキー登録促進バナー
│   │   │   ├── ChatMessages.tsx           # ユーザーメッセージ表示
│   │   │   ├── CodeInput.tsx              # コード入力エリア
│   │   │   ├── EmptyState.tsx             # 空状態表示
│   │   │   ├── InputArea.tsx              # 入力エリア統合コンポーネント
│   │   │   ├── ModelSelector.tsx          # モデル選択UI
│   │   │   ├── OfflineBanner.tsx          # オフライン警告バナー
│   │   │   ├── ReviewResult.tsx           # AIレスポンス表示（Markdown）
│   │   │   ├── ReviewStyleSelector.tsx    # レビュースタイル選択
│   │   │   ├── TinySwallowDownloader.tsx  # TinySwallowダウンロードUI
│   │   │   └── index.ts                   # エクスポート集約
│   │   │
│   │   ├── review/               # /new と /history/[id] で共有
│   │   │   ├── CodeReviewClient.tsx       # 共通レビュークライアント
│   │   │   └── index.ts
│   │   │
│   │   ├── history/              # /history ページ専用
│   │   │   ├── EmptyState.tsx             # 空状態表示
│   │   │   ├── HistoryItem.tsx            # 履歴アイテム
│   │   │   ├── HistoryList.tsx            # 履歴リスト
│   │   │   ├── Pagination.tsx             # ページネーション
│   │   │   └── index.ts
│   │   │
│   │   ├── settings/             # /settings ページ専用
│   │   │   ├── ApiKeyBanner.tsx           # APIキー未登録バナー
│   │   │   ├── ApiKeyDisplay.tsx          # APIキー表示（マスク処理）
│   │   │   ├── ApiKeyForm.tsx             # APIキー登録フォーム
│   │   │   ├── ApiKeyManagement.tsx       # APIキー管理統合
│   │   │   ├── ApiKeySection.tsx          # APIキーセクション
│   │   │   ├── PreferencesSection.tsx     # 設定セクション
│   │   │   ├── ProfileSection.tsx         # プロフィールセクション
│   │   │   ├── SettingsLayout.tsx         # 設定レイアウト
│   │   │   ├── SettingsPageClient.tsx     # Client Component
│   │   │   ├── SettingsSidebar.tsx        # 設定サイドバー
│   │   │   └── index.ts
│   │   │
│   │   └── shared/               # 複数ページで共有
│   │       ├── CodeEditor.tsx             # Monaco Editor統合
│   │       ├── CustomSelect.tsx           # カスタムセレクトボックス
│   │       └── index.ts
│   │
│   ├── layout/                   # レイアウトコンポーネント
│   │   ├── Header.tsx                     # ヘッダー（ロゴ、ナビ、ユーザーメニュー）
│   │   ├── Sidebar.tsx                    # サイドバー（履歴10件、プロフィール）
│   │   └── Layout.tsx                     # 共通レイアウト
│   │
│   ├── ui/                       # 汎用UIコンポーネント
│   │   ├── Alert.tsx                      # アラート
│   │   ├── Button.tsx                     # ボタン
│   │   ├── Card.tsx                       # カード
│   │   ├── ErrorBoundary.tsx              # エラーバウンダリ
│   │   ├── Input.tsx                      # 入力フィールド
│   │   ├── NotificationProvider.tsx       # 通知プロバイダー
│   │   └── Toast.tsx                      # トースト通知
│   │
│   └── Banner.tsx                # 汎用バナーコンポーネント
│
├── hooks/                        # カスタムフック
│   ├── useAuth.ts                         # 認証状態管理
│   ├── useErrorHandler.tsx                # エラーハンドリング
│   ├── useLocalStorage.ts                 # ローカルストレージ
│   ├── useNetworkState.ts                 # ネットワーク状態監視
│   ├── useProcessingPattern.ts            # 処理パターン判定
│   └── useToast.ts                        # トースト通知
│
├── lib/                          # ライブラリ・ユーティリティ
│   ├── api/                      # API クライアント
│   │   ├── apiKeys.ts                     # APIキー管理API
│   │   ├── client.ts                      # API クライアント基底
│   │   ├── server.ts                      # サーバーサイドAPI
│   │   ├── sessions.ts                    # セッション管理API
│   │   └── users.ts                       # ユーザー管理API
│   │
│   ├── security/                 # セキュリティユーティリティ
│   │   └── sanitize.ts                    # XSS対策サニタイズ
│   │
│   ├── services/                 # サービス層
│   │   └── tinyswallow.ts                 # TinySwallow WebLLM統合
│   │
│   ├── theme/                    # テーマ設定
│   │   └── settingsTheme.ts               # 設定ページテーマ
│   │
│   ├── utils/                    # ユーティリティ関数
│   │   └── detectLanguage.ts              # プログラミング言語検出
│   │
│   ├── validation/               # バリデーション
│   │   └── schemas.ts                     # Zodスキーマ
│   │
│   ├── auth.ts                            # NextAuth設定
│   └── constants.ts                       # 定数定義
│
├── types/                        # TypeScript型定義
│   └── apiKey.ts                          # APIキー型定義
│
├── __tests__/                    # テストファイル
│   └── lib/
│       ├── api/
│       │   └── users.test.ts
│       └── security/
│           └── sanitize.test.ts
│
├── e2e/                          # E2Eテスト（Playwright）
├── public/                       # 静的ファイル
├── next.config.ts                # Next.js設定
├── tsconfig.json                 # TypeScript設定
├── biome.json                    # Biomeフォーマッター設定
└── package.json                  # 依存関係
```

### バックエンド詳細構成（backend/）

```
backend/
├── app/                          # FastAPI アプリケーション
│   ├── __init__.py
│   ├── main.py                   # FastAPI エントリーポイント
│   │
│   ├── api/                      # API レイヤー
│   │   ├── __init__.py
│   │   ├── deps.py               # 依存性注入（DB、認証等）
│   │   │
│   │   └── v1/                   # API v1
│   │       ├── __init__.py
│   │       │
│   │       ├── api_keys/         # APIキー管理
│   │       │   ├── __init__.py
│   │       │   └── router.py     # POST /api-keys（登録・更新）
│   │       │
│   │       ├── reviews/          # コードレビュー
│   │       │   ├── __init__.py
│   │       │   ├── router.py     # POST /reviews（レビュー実行）
│   │       │   └── schemas.py    # リクエスト・レスポンススキーマ
│   │       │
│   │       ├── sessions/         # セッション管理
│   │       │   ├── __init__.py
│   │       │   └── router.py     # GET /sessions（履歴取得）
│   │       │
│   │       └── users/            # ユーザー管理
│   │           ├── __init__.py
│   │           └── router.py     # GET /users/me（現在ユーザー）
│   │
│   ├── core/                     # コア機能
│   │   ├── __init__.py
│   │   ├── config.py             # 設定管理（環境変数）
│   │   ├── database.py           # DB接続・セッション管理
│   │   ├── exception_handlers.py # グローバルエラーハンドラー
│   │   ├── output_filter.py      # 出力フィルタリング
│   │   ├── prompt_injection_detector.py  # プロンプトインジェクション検出
│   │   └── rate_limiter.py       # レート制限
│   │
│   ├── models/                   # SQLAlchemy モデル
│   │   ├── __init__.py
│   │   ├── base.py               # Base モデル
│   │   ├── user.py               # User モデル
│   │   ├── chat_session.py       # ChatSession モデル
│   │   └── message.py            # Message モデル
│   │
│   ├── schemas/                  # Pydantic スキーマ（API入出力）
│   │   ├── __init__.py
│   │   ├── api_key.py            # APIキースキーマ
│   │   ├── user.py               # ユーザースキーマ
│   │   ├── chat_session.py       # セッションスキーマ
│   │   └── message.py            # メッセージスキーマ
│   │
│   └── services/                 # ビジネスロジック層
│       ├── __init__.py
│       ├── kms_service.py        # Google Cloud KMS暗号化
│       └── openai_service.py     # OpenAI API プロキシ
│
├── alembic/                      # DB マイグレーション
│   ├── env.py                    # Alembic環境設定
│   └── versions/                 # マイグレーションファイル
│       ├── e1261ab658aa_create_users_chat_sessions_messages_.py
│       ├── cca2cd39f645_add_openai_api_key_encrypted_column.py
│       └── d5a3b2c8f123_remove_openai_api_key_column.py
│
├── tests/                        # テスト
│   ├── __init__.py
│   ├── test_api_keys.py          # APIキー管理テスト
│   ├── test_database.py          # DB接続テスト
│   ├── test_openai_service.py    # OpenAIサービステスト
│   ├── test_output_filter.py     # 出力フィルタテスト
│   ├── test_prompt_injection_detector.py  # プロンプトインジェクションテスト
│   ├── test_rate_limit.py        # レート制限テスト
│   ├── test_reviews_api.py       # レビューAPIテスト
│   └── test_users_api.py         # ユーザーAPIテスト
│
├── alembic.ini                   # Alembic設定
├── pyproject.toml                # Ruffフォーマッター設定
├── requirements.txt              # 依存関係
└── pytest.ini                    # pytest設定
```

### ファイル配置の重要原則

#### フロントエンド

1. **ページ単位でコンポーネントを整理**
   - `components/features/new/` - /newページ専用
   - `components/features/settings/` - /settingsページ専用
   - `components/features/shared/` - 複数ページで共有

2. **Server/Client Componentの分離**
   - `app/[page]/page.tsx` - Server Component（データ取得）
   - `app/[page]/[Page]Client.tsx` - Client Component（インタラクション）

3. **index.tsでエクスポート集約**
   - 各featureディレクトリに`index.ts`を配置
   - インポートパスを簡潔に: `@/components/features/new`

#### バックエンド

1. **レイヤードアーキテクチャ**
   - `api/` - ルーティング・リクエスト処理
   - `services/` - ビジネスロジック
   - `models/` - データモデル
   - `schemas/` - API入出力スキーマ
   - `core/` - 共通機能

2. **機能単位でディレクトリ分割**
   - `api/v1/api_keys/` - APIキー管理
   - `api/v1/reviews/` - レビュー機能
   - `api/v1/sessions/` - セッション管理

3. **テストファイルの命名規則**
   - `test_[module_name].py` - モジュール名に対応
   - テスト関数: `test_[機能名]`

---

## 🎨 フロントエンド開発

### 重要な実装原則（必読）

このプロジェクトのフロントエンド実装では、以下の原則を厳守してください：

#### 1. SSRとServer Componentsを最大限活用

**原則**: できる限りServer Componentsを使用し、必要な場合のみClient Componentsを使用する

```typescript
// ✅ 良い例: Server Componentでデータ取得
// app/new/page.tsx
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import NewPageClient from './NewPageClient';

export default async function NewPage() {
  const session = await getServerSession(authOptions);
  const user = session ? await getUser(session.user.id) : null;

  return (
    <NewPageClient
      session={session}
      hasApiKey={!!user?.openai_api_key_encrypted}
    />
  );
}

// ✅ 良い例: Client ComponentはインタラクションのみINFO
// app/new/NewPageClient.tsx
'use client';

import { useState } from 'react';

export default function NewPageClient({ session, hasApiKey }) {
  const [messages, setMessages] = useState([]);
  // クライアントサイドのインタラクション処理のみ
  return (...)
}
```

**Server/Client Component分離パターン**:
- Server Component: データ取得、認証チェック、初期値設定
- Client Component: ユーザーインタラクション、状態管理、イベントハンドリング

#### 2. Styled Componentsを最大活用、SXは1プロパティまで

**原則**: スタイリングはStyled Componentsを使用し、SXプロパティは単一プロパティの場合のみ許可

```typescript
// ✅ 良い例: Styled Componentsを使用
const MessageCard = styled(Card)(({ theme }) => ({
  maxWidth: '80%',
  backgroundColor: theme.palette.background.paper,
  borderRadius: '16px',
  padding: theme.spacing(2),
  wordBreak: 'break-word',
}));

// ✅ 許可: SXは1プロパティのみ
<Box sx={{ mt: 2 }}>...</Box>

// ❌ 悪い例: SXで複数プロパティ
<Box sx={{ mt: 2, p: 3, borderRadius: '8px' }}>...</Box>
// ↓ これをStyled Componentに変更:
const StyledBox = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(2),
  padding: theme.spacing(3),
  borderRadius: '8px',
}));
```

**理由**:
- Styled Componentsは型安全性が高い
- パフォーマンスが向上（CSS-in-JSの最適化）
- コンポーネントの再利用性が向上
- テーマ一貫性の維持が容易

#### 3. Styled Componentsの命名規則とコメント

**原則**: 説明的な名前を使用し、機能的な特記事項がある場合のみコメントを記載

```typescript
// ✅ 良い例: 説明的な名前、コメント不要
const HeaderBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  padding: theme.spacing(2),
}));

const KeyIcon = styled('span')({
  fontSize: '24px',
  marginRight: '8px',
});

const LoadingBox = styled(Box)({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  minHeight: '200px',
}));

// ✅ 良い例: 機能的な特記事項があるためコメント付き
const StickyHeader = styled(Box)({
  position: 'sticky',  // ページスクロール時も固定表示
  top: 0,
  zIndex: 1000,  // 他要素より前面に表示
  backgroundColor: 'white',
});

const IndependentScrollArea = styled(Box)({
  overflowY: 'auto',  // 独立したスクロール領域
  maxHeight: '500px',
});

// ❌ 悪い例: 自明な内容のコメント
const Container = styled(Box)({
  padding: '16px',  // パディング16px
  margin: '8px',    // マージン8px
});
```

**コメントが必要なケース**:
- sticky position、z-index制御
- 独立スクロール領域
- 特殊なレイアウト制御
- パフォーマンス最適化のための特殊実装

#### 4. コンポーネントファイルの構成順序

**原則**: 以下の順序でコードを配置する

```typescript
// 1. import文
import { useState } from 'react';
import { styled, Box } from '@mui/material';

// 2. アイコンコンポーネント（SVG等）
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18">
    {/* SVG content */}
  </svg>
);

// 3. メインコンポーネント（export default）
const LoginPage = () => {
  const [email, setEmail] = useState('');

  return (
    <Container>
      <GoogleIcon />
      <StyledButton>ログイン</StyledButton>
    </Container>
  );
};

export default LoginPage;

// 4. Styled Components（メインコンポーネントの後）
const Container = styled(Box)({
  padding: '24px',
});

const StyledButton = styled('button')({
  backgroundColor: '#3B82F6',
  color: 'white',
  padding: '12px 24px',
});
```

#### 5. Provider集約ルール

**原則**: 全てのProviderは`app/providers.tsx`に集約し、アプリ全体に適用する

```typescript
// ✅ 正しい: app/providers.tsx
'use client';

import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { theme } from '@/styles/theme';

export const Providers = ({ children }: { children: React.ReactNode }) => {
  return (
    <SessionProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </SessionProvider>
  );
};

// app/layout.tsx
import { Providers } from './providers';

export default function RootLayout({ children }) {
  return (
    <html lang="ja">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

#### 6. 関数定義はアロー関数を使用

**原則**: 全ての関数定義はアロー関数を使用する

```typescript
// ✅ 正しい
const handleSubmit = async (data: FormData) => {
  // 処理
};

const calculateTotal = (items: Item[]): number => {
  return items.reduce((sum, item) => sum + item.price, 0);
};

// ❌ 間違い
function handleSubmit(data: FormData) {
  // 処理
}

function calculateTotal(items: Item[]): number {
  return items.reduce((sum, item) => sum + item.price, 0);
}
```

#### 7. try-finallyパターンでクリーンアップを保証

**原則**: 非同期処理やリソース管理では必ずtry-finallyを使用してクリーンアップを保証する

```typescript
// ✅ 良い例: ストリーミング処理のクリーンアップ
const handleSendMessage = async (content: string) => {
  setIsGenerating(true);

  try {
    for await (const chunk of service.generateStreaming(messages)) {
      fullResponse += chunk;
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? { ...msg, content: fullResponse }
            : msg
        )
      );
    }
  } finally {
    // ストリーミング完了後、必ず生成中フラグをfalseにする
    setIsGenerating(false);
  }
};

// ✅ 良い例: API呼び出しのクリーンアップ
const fetchData = async () => {
  setLoading(true);

  try {
    const data = await api.fetch();
    setData(data);
  } catch (error) {
    setError(error);
  } finally {
    // エラーの有無に関わらず、必ずローディングフラグをfalseにする
    setLoading(false);
  }
};
```

### Next.js 15実装

```javascript
// next.config.js
const nextConfig = {
  experimental: { turbo: {} },
  images: {
    domains: ['lh3.googleusercontent.com'],
  },
}
```

```typescript
// app/page.tsx - ルートページ（リダイレクト）
import { redirect } from 'next/navigation';

export default function RootPage() {
  redirect('/new');
}

// app/new/page.tsx - 新規レビューページ（Server Component）
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import NewPageClient from './NewPageClient';

export default async function NewPage() {
  // Server Componentでデータ取得
  const session = await getServerSession(authOptions);
  const user = session ? await getUser(session.user.id) : null;

  return (
    <main>
      <Suspense fallback={<div>読み込み中...</div>}>
        <NewPageClient
          session={session}
          hasApiKey={!!user?.openai_api_key_encrypted}
        />
      </Suspense>
    </main>
  );
}
```

```typescript
// components/features/new/NewPageClient.tsx
'use client';

const NewPageClient = ({ session, hasApiKey }) => {
  const [code, setCode] = useState('');
  const maxLength = session ? 20000 : 1000;

  const handleReview = async () => {
    if (!code || code.length > maxLength) {
      showNotification({
        type: 'warning',
        message: `コードは${maxLength}文字以内で入力してください`
      });
      return;
    }

    // レビュー実行...
  };

  return (
    <Container>
      <CodeEditor value={code} onChange={setCode} maxLength={maxLength} />
      <ReviewButton onClick={handleReview}>レビュー実行</ReviewButton>
    </Container>
  );
};

export default NewPageClient;

// Styled Components
const Container = styled('div')({
  padding: '24px',
  maxWidth: '1200px',
  margin: '0 auto',
});

const ReviewButton = styled('button')({
  backgroundColor: '#3B82F6',
  color: 'white',
  padding: '12px 24px',
  borderRadius: '8px',
  border: 'none',
  cursor: 'pointer',
});
```

### Material-UI v7 + Emotion

```typescript
// styles/theme/index.ts
export const theme = createTheme({
  palette: {
    primary: { main: '#1976d2' },
    secondary: { main: '#dc004e' },
    background: { default: '#f5f5f5' }
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none' }
      }
    }
  }
});
```

#### Styled Componentsユーティリティ

```typescript
// styles/styled/mixins.ts - 再利用可能なスタイル
import { css } from 'styled-components';

// 影の段階的定義
export const elevation = {
  0: css`
    box-shadow: none;
  `,
  1: css`
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.24);
  `,
  2: css`
    box-shadow: 0 3px 6px rgba(0, 0, 0, 0.16), 0 3px 6px rgba(0, 0, 0, 0.23);
  `,
  3: css`
    box-shadow: 0 10px 20px rgba(0, 0, 0, 0.19), 0 6px 6px rgba(0, 0, 0, 0.23);
  `,
};

// フレックスボックスのショートハンド
export const flexCenter = css`
  display: flex;
  justify-content: center;
  align-items: center;
`;

// トランジション
export const transition = (property = 'all', duration = '0.3s') => css`
  transition: ${property} ${duration} cubic-bezier(0.4, 0, 0.2, 1);
`;

// テキスト省略
export const textEllipsis = css`
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;
```

```typescript
// styles/styled/breakpoints.ts - レスポンシブブレークポイント
const breakpoints = {
  xs: 0,
  sm: 600,
  md: 960,
  lg: 1280,
  xl: 1920,
};

export const media = {
  xs: `@media (min-width: ${breakpoints.xs}px)`,
  sm: `@media (min-width: ${breakpoints.sm}px)`,
  md: `@media (min-width: ${breakpoints.md}px)`,
  lg: `@media (min-width: ${breakpoints.lg}px)`,
  xl: `@media (min-width: ${breakpoints.xl}px)`,
};

// 使用例
// ${media.md} {
//   padding: 24px;
// }
```

### エラーハンドリング戦略

| エラー種別 | 表示方法 | 対応 |
|-----------|---------|------|
| 入力検証 | インライン表示 | 即座に修正可能 |
| ネットワーク | トースト通知 | 再試行ボタン |
| 認証エラー | モーダル | 再ログイン誘導 |
| レート制限 | プログレスバー | 待機時間表示 |

```typescript
// hooks/useErrorHandler.ts - エラーハンドリングフック
import { useCallback } from 'react';
import { useSnackbar } from 'notistack';
import { useRouter } from 'next/navigation';

interface ErrorHandlerOptions {
  showNotification?: boolean;
  redirect?: string;
  fallback?: () => void;
}

export function useErrorHandler() {
  const { enqueueSnackbar } = useSnackbar();
  const router = useRouter();

  const handleError = useCallback(
    (error: any, options: ErrorHandlerOptions = {}) => {
      console.error('Error caught:', error);

      // HTTPステータスコードに基づく処理
      if (error.response) {
        const { status, data } = error.response;

        switch (status) {
          case 400:
            // バリデーションエラー
            enqueueSnackbar(
              data.detail || 'リクエストが無効です。入力内容を確認してください。',
              { variant: 'warning', autoHideDuration: 5000 }
            );
            break;

          case 401:
            // 認証エラー
            enqueueSnackbar('セッションが切れました。再度ログインしてください。', {
              variant: 'error',
              persist: true,
              action: (key) => (
                <button
                  onClick={() => {
                    router.push('/login');
                    closeSnackbar(key);
                  }}
                >
                  ログイン画面へ
                </button>
              ),
            });
            break;

          case 403:
            // 権限エラー
            enqueueSnackbar(
              data.detail || 'この操作を実行する権限がありません。',
              { variant: 'error' }
            );
            if (options.redirect) {
              router.push(options.redirect);
            }
            break;

          case 429:
            // レート制限
            const retryAfter = error.response.headers['retry-after'] || 60;
            enqueueSnackbar(
              `リクエスト制限に達しました。${retryAfter}秒後に再試行してください。`,
              {
                variant: 'warning',
                autoHideDuration: retryAfter * 1000,
                action: (key) => (
                  <CircularProgress size={20} color="inherit" />
                ),
              }
            );
            break;

          case 500:
          case 502:
          case 503:
            // サーバーエラー
            enqueueSnackbar(
              'サーバーエラーが発生しました。しばらく経ってから再試行してください。',
              { variant: 'error' }
            );
            break;

          default:
            enqueueSnackbar(
              data.detail || '予期しないエラーが発生しました。',
              { variant: 'error' }
            );
        }
      } else if (error.request) {
        // ネットワークエラー
        enqueueSnackbar(
          'ネットワークエラーが発生しました。接続を確認してください。',
          {
            variant: 'error',
            action: (key) => (
              <button onClick={() => window.location.reload()}>
                再読み込み
              </button>
            ),
          }
        );
      } else {
        // その他のエラー
        enqueueSnackbar(
          error.message || '予期しないエラーが発生しました。',
          { variant: 'error' }
        );
      }

      // フォールバック処理の実行
      if (options.fallback) {
        options.fallback();
      }
    },
    [enqueueSnackbar, router]
  );

  return { handleError };
}
```

```typescript
// components/ErrorBoundary.tsx - エラーバウンダリコンポーネント
import React, { Component, ReactNode } from 'react';
import { Alert, Button, Container, Typography } from '@mui/material';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);

    // エラーログを送信（本番環境のみ）
    if (process.env.NODE_ENV === 'production') {
      // Sentryなどのエラートラッキングサービスへ送信
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <Container maxWidth="sm" sx={{ mt: 8 }}>
          <Alert severity="error" sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              エラーが発生しました
            </Typography>
            <Typography variant="body2" sx={{ mb: 2 }}>
              申し訳ございません。予期しないエラーが発生しました。
              問題が解決しない場合は、サポートまでお問い合わせください。
            </Typography>
            {process.env.NODE_ENV === 'development' && (
              <Typography
                variant="caption"
                component="pre"
                sx={{
                  mt: 2,
                  p: 1,
                  bgcolor: 'grey.100',
                  borderRadius: 1,
                  overflow: 'auto',
                }}
              >
                {this.state.error?.stack}
              </Typography>
            )}
          </Alert>
          <Button
            variant="contained"
            onClick={() => window.location.reload()}
            fullWidth
          >
            ページを再読み込み
          </Button>
        </Container>
      );
    }

    return this.props.children;
  }
}
```

```typescript
// components/features/NotificationProvider.tsx - 通知プロバイダー
import { SnackbarProvider, SnackbarProviderProps } from 'notistack';
import { IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const notistackRef = React.createRef<SnackbarProvider>();

  const onClickDismiss = (key: string | number) => () => {
    notistackRef.current?.closeSnackbar(key);
  };

  return (
    <SnackbarProvider
      ref={notistackRef}
      maxSnack={3}
      anchorOrigin={{
        vertical: 'top',
        horizontal: 'right',
      }}
      preventDuplicate
      autoHideDuration={5000}
      action={(key) => (
        <IconButton size="small" color="inherit" onClick={onClickDismiss(key)}>
          <CloseIcon fontSize="small" />
        </IconButton>
      )}
      // バリアント別のスタイル設定
      iconVariant={{
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️',
      }}
    >
      {children}
    </SnackbarProvider>
  );
}
```

#### フォームバリデーション

```typescript
// components/features/ApiKeyForm.tsx - APIキー登録フォーム
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TextField, Button, FormHelperText } from '@mui/material';

// バリデーションスキーマ
const apiKeySchema = z.object({
  apiKey: z
    .string()
    .min(1, 'APIキーを入力してください')
    .regex(/^sk-[a-zA-Z0-9]{48}$/, 'APIキーの形式が正しくありません'),
});

type ApiKeyFormData = z.infer<typeof apiKeySchema>;

export function ApiKeyForm() {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ApiKeyFormData>({
    resolver: zodResolver(apiKeySchema),
    defaultValues: {
      apiKey: '',
    },
  });

  const onSubmit = async (data: ApiKeyFormData) => {
    try {
      const response = await fetch('/api/user/api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail);
      }

      // 成功時の処理
      showNotification({
        type: 'success',
        message: 'APIキーを保存しました',
      });
    } catch (error) {
      showNotification({
        type: 'error',
        message: error.message || 'APIキーの保存に失敗しました',
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Controller
        name="apiKey"
        control={control}
        render={({ field }) => (
          <TextField
            {...field}
            fullWidth
            type="password"
            label="OpenAI APIキー"
            placeholder="sk-..."
            error={!!errors.apiKey}
            helperText={errors.apiKey?.message}
            disabled={isSubmitting}
            InputProps={{
              autoComplete: 'new-password',
            }}
          />
        )}
      />

      {errors.apiKey && (
        <FormHelperText error>
          {errors.apiKey.message}
        </FormHelperText>
      )}

      <Button
        type="submit"
        variant="contained"
        fullWidth
        disabled={isSubmitting}
        sx={{ mt: 2 }}
      >
        {isSubmitting ? '保存中...' : 'APIキーを保存'}
      </Button>
    </form>
  );
}
```

### フロントエンドセキュリティ実装

#### Content Security Policy (CSP)

```typescript
// app/layout.tsx - CSPメタタグ設定
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <head>
        <meta
          httpEquiv="Content-Security-Policy"
          content="
            default-src 'self';
            script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net;
            style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
            font-src 'self' https://fonts.gstatic.com;
            img-src 'self' data: https:;
            connect-src 'self' https://api.openai.com;
            frame-src 'none';
            object-src 'none';
            base-uri 'self';
            form-action 'self';
            upgrade-insecure-requests;
          "
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

#### XSS防止策

```typescript
// lib/security/sanitize.ts - サニタイズユーティリティ
import DOMPurify from 'isomorphic-dompurify';

// HTMLサニタイズ設定
const SANITIZE_CONFIG = {
  ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'code', 'pre'],
  ALLOWED_ATTR: ['href', 'target', 'rel'],
  ALLOW_DATA_ATTR: false,
};

export function sanitizeHTML(dirty: string): string {
  return DOMPurify.sanitize(dirty, SANITIZE_CONFIG);
}

// コードスニペットのサニタイズ
export function sanitizeCode(code: string): string {
  // HTMLエンティティをエスケープ
  return code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

// URLサニタイズ
export function sanitizeURL(url: string): string {
  try {
    const parsed = new URL(url);
    // HTTPSまたはHTTPのみ許可
    if (!['https:', 'http:'].includes(parsed.protocol)) {
      throw new Error('Invalid protocol');
    }
    return parsed.toString();
  } catch {
    return '';
  }
}
```

#### セキュアなCookie管理

```typescript
// lib/security/cookies.ts - Cookie管理ユーティリティ
import { serialize, parse } from 'cookie';

interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: 'strict' | 'lax' | 'none';
  maxAge?: number;
  domain?: string;
  path?: string;
}

const DEFAULT_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: 60 * 60, // 1時間（アクセストークン用）
};

// セキュアなCookie設定
export function setSecureCookie(
  name: string,
  value: string,
  options: CookieOptions = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  return serialize(name, value, opts);
}

// リフレッシュトークン用の長期Cookie設定
export function setRefreshTokenCookie(token: string): string {
  return setSecureCookie('refresh_token', token, {
    maxAge: 60 * 60 * 24 * 7, // 1週間
    sameSite: 'lax', // OAuth redirect用
  });
}
```

#### CSRF対策

```typescript
// lib/security/csrf.ts - CSRF対策
import crypto from 'crypto';

// CSRFトークン生成
export function generateCSRFToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// CSRFトークン検証ミドルウェア
export async function validateCSRFToken(
  request: Request,
  token: string
): Promise<boolean> {
  const headerToken = request.headers.get('X-CSRF-Token');
  const formToken = (await request.formData()).get('csrf_token');

  return (
    (headerToken && headerToken === token) ||
    (formToken && formToken === token)
  );
}
```

### モダンエラーハンドリングのベストプラクティス

1. **ユーザーフレンドリーなメッセージ**
   - 技術的な詳細は隠蔽
   - 明確な対処方法を提示
   - 適切な重要度レベルで通知

2. **プログレッシブエンハンスメント**
   - 基本機能は常に動作
   - エラー時のフォールバック
   - オフライン対応

3. **エラーの可視化**
   - 開発環境では詳細表示
   - 本番環境では概要のみ
   - エラートラッキング統合

4. **リトライ戦略**
   - 指数バックオフ
   - 最大リトライ回数制限
   - ユーザーへの進捗通知

// 使用例
// ${media.md} {
//   padding: 24px;
// }
```

#### コンポーネント実装例

```typescript
// components/ui/Button/Button.tsx
import { Button as MuiButton, ButtonProps, CircularProgress } from '@mui/material';
import { styled } from '@mui/material/styles';

// styled-componentsパターン（MUI v5）
const StyledButton = styled(MuiButton)(({ theme }) => ({
  borderRadius: theme.spacing(1),
  padding: theme.spacing(1, 3),
  fontWeight: 600,
}));

interface CustomButtonProps extends ButtonProps {
  loading?: boolean;
}

export function Button({ loading, children, disabled, ...props }: CustomButtonProps) {
  return (
    <StyledButton
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <CircularProgress size={20} color="inherit" />
      ) : (
        children
      )}
    </StyledButton>
  );
}
```

### Monaco Editor実装

```typescript
// components/features/CodeEditor/CodeEditor.tsx
'use client';

import { useRef, useEffect } from 'react';
import Editor, { Monaco } from '@monaco-editor/react';
import { editor } from 'monaco-editor';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  language?: string;
}

export default function CodeEditor({
  value,
  onChange,
  maxLength,
  language = 'javascript'
}: CodeEditorProps) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

  const handleEditorDidMount = (
    editor: editor.IStandaloneCodeEditor,
    monaco: Monaco
  ) => {
    editorRef.current = editor;

    // 文字数制限のバリデーション
    editor.onDidChangeModelContent(() => {
      const content = editor.getValue();
      if (content.length > maxLength) {
        // 制限を超えた場合は元に戻す
        editor.setValue(value);
        alert(`コードは${maxLength}文字以内で入力してください`);
      }
    });
  };

  return (
    <div className="border rounded-lg overflow-hidden">
      <Editor
        height="400px"
        language={language}
        value={value}
        onChange={(val) => onChange(val || '')}
        onMount={handleEditorDidMount}
        theme="vs-dark"
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          automaticLayout: true,
        }}
      />
    </div>
  );
}
```

### NextAuth.js認証実装

```typescript
// app/api/auth/[...nextauth]/route.ts
import NextAuth, { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import jwt from 'jsonwebtoken';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 60 * 60, // 1時間（アクセストークン）
  },

  jwt: {
    secret: process.env.NEXTAUTH_SECRET,
    encode: async ({ secret, token }) => {
      // カスタムJWT生成（バックエンドと共通化）
      return jwt.sign(token!, secret, {
        algorithm: 'HS256',
        expiresIn: '1h', // 1時間
      });
    },
    decode: async ({ secret, token }) => {
      // JWT検証
      return jwt.verify(token!, secret) as any;
    },
  },

  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
      }
      return session;
    },
  },

  pages: {
    signIn: '/login',
    error: '/auth/error',
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
```

---

## 🛡️ セキュリティライブラリ

### フロントエンド（Next.js 15）

```json
// package.json
{
  "dependencies": {
    // XSS対策
    "dompurify": "^3.1.7",
    "isomorphic-dompurify": "^2.16.0",

    // CSRF対策
    "@edge-csrf/nextjs": "^2.4.1",

    // バリデーション
    "zod": "^3.23.8",
    "@hookform/resolvers": "^3.9.1",

    // 認証
    "next-auth": "^4.24.10",
    "jose": "^5.9.6",

    // セキュリティヘッダー
    "next-secure-headers": "^2.2.0"
  }
}
```

#### XSS防止実装

```typescript
// lib/security/xss.ts
import DOMPurify from 'isomorphic-dompurify';

export const sanitizeHTML = (dirty: string): string => {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'code', 'pre'],
    ALLOWED_ATTR: ['class'],
  });
};
```

#### CSRF対策実装

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import { createCsrfMiddleware } from '@edge-csrf/nextjs';

const csrfMiddleware = createCsrfMiddleware({
  secret: process.env.CSRF_SECRET!,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'strict',
  },
});

export async function middleware(request: Request) {
  const response = NextResponse.next();

  // CSRF保護
  await csrfMiddleware(request, response);

  // セキュリティヘッダー
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  return response;
}

export const config = {
  matcher: ['/api/:path*', '/settings/:path*'],
};
```

### バックエンド（FastAPI）

```txt
# requirements.txt

# セキュリティ
passlib[bcrypt]==1.7.4      # パスワードハッシュ
python-jose[cryptography]==3.3.0  # JWT
pwdlib==0.2.1               # パスワード強度検証

# 検証
pydantic[email]==2.10.3
email-validator==2.2.0

# 認証・暗号化
cryptography==43.0.3
google-cloud-kms==2.25.0

# レート制限
slowapi==0.1.9
```

#### 入力検証の実装

```python
# app/core/validators.py
from pydantic import BaseModel, Field, validator
import re

class SecureCodeReviewRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=20000)
    model_name: str = Field(..., regex="^(tinyswallow|gpt-4o)$")

    @validator('code')
    def sanitize_code(cls, v):
        # 制御文字を除去
        return re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', v)
```

#### レート制限実装

```python
# app/core/rate_limit.py
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"]
)

# 使用例
@app.post("/api/v1/review")
@limiter.limit("10 per minute")
async def create_review(request: Request):
    pass
```

## 🔧 バックエンド開発

### FastAPI基本設定

```python
# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="AI Code Reviewer API")

# CORS設定
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")

@app.get("/health")
async def health_check():
    return {"status": "healthy"}
```

### 設定管理

```python
# app/core/config.py
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # セキュリティ
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60  # 1時間
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 1週間

    # データベース
    DATABASE_URL: str

    # Google Cloud
    GCP_PROJECT_ID: str
    GCP_KMS_KEYRING: str = "api-keys"
    GCP_KMS_KEY: str = "openai-api-key"

    class Config:
        env_file = ".env"

settings = Settings()
```

### データベース設定

```python
# app/core/database.py
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession

engine = create_async_engine(settings.DATABASE_URL)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)
Base = declarative_base()

# app/models/user.py
class User(Base):
    __tablename__ = "users"

    id = Column(UUID, primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False)
    name = Column(String(255))
    openai_api_key_encrypted = Column(Text)
    created_at = Column(DateTime, server_default=func.now())
```

### APIルーター実装

```python
# app/api/v1/reviews/router.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.api.v1.reviews.schemas import (
    CodeReviewRequest,
    CodeReviewResponse
)
from app.services.review_service import ReviewService
from app.core.rate_limiter import rate_limit

router = APIRouter()

@router.post("/", response_model=CodeReviewResponse)
@rate_limit(calls=10, period=60)  # レート制限: 10回/分
async def create_code_review(
    request: CodeReviewRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):
    """
    コードレビュー実行エンドポイント

    - ゲスト: TinySwallowのみ、入力1,000文字、プロンプト総量20,000文字
    - ログイン: TinySwallow/GPT-4o選択可、入力10,000文字、プロンプト総量50,000文字
    """

    # 文字数制限チェック（入力フォーム）
    max_length = 10000 if current_user else 1000
    if len(request.code) > max_length:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"コードは{max_length}文字以内で入力してください"
        )

    # モデル使用権限チェック
    if request.model_name == "gpt-4o":
        if not current_user:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="GPT-4oの使用にはログインが必要です"
            )

        if not current_user.openai_api_key_encrypted:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="GPT-4oの使用にはAPIキーの登録が必要です"
            )

    # レビュー実行
    review_service = ReviewService(db)
    try:
        result = await review_service.execute_review(
            code=request.code,
            model_name=request.model_name,
            style=request.style,
            user=current_user,
            language=request.language
        )

        return CodeReviewResponse(
            review_text=result["review_text"],
            model_name=result["model_name"],
            tokens_used=result.get("tokens_used", 0),
            language=result["language"]
        )

    except Exception as e:
        logger.error(f"レビュー実行エラー: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="レビューの実行に失敗しました"
        )
```

### サービス層実装

```python
# app/services/review_service.py
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
import openai
import logging

from app.models.user import User
from app.models.chat_session import ChatSession
from app.models.message import Message
from app.services.kms_service import KMSService
from app.core.config import settings

logger = logging.getLogger(__name__)

class ReviewService:
    """コードレビューサービス"""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.kms_service = KMSService()

    async def execute_review(
        self,
        code: str,
        model_name: str,
        style: str,
        user: Optional[User],
        language: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        コードレビュー実行

        Args:
            code: レビュー対象コード
            model_name: 使用モデル（tinyswallow/gpt-4o）
            style: レビュースタイル（review/explain）
            user: ログインユーザー（オプション）
            language: プログラミング言語（自動判定）

        Returns:
            レビュー結果
        """

        # 言語自動判定（簡易版）
        if not language:
            language = self._detect_language(code)

        # プロンプト生成
        prompt = self._build_prompt(code, style, language)

        # モデル別処理
        if model_name == "tinyswallow":
            # TinySwallowはフロントエンドで処理するため、
            # ここではプロンプトのみ返す
            review_text = prompt
            tokens_used = 0

        elif model_name == "gpt-4o":
            # APIキー復号化
            api_key = await self.kms_service.decrypt_api_key(
                user.openai_api_key_encrypted
            )

            # OpenAI API呼び出し
            review_text, tokens_used = await self._call_openai(
                api_key, prompt
            )

        else:
            raise ValueError(f"不明なモデル: {model_name}")

        # セッション保存（ログインユーザーのみ）
        if user:
            await self._save_session(
                user, code, review_text, model_name,
                language, tokens_used
            )

        return {
            "review_text": review_text,
            "model_name": model_name,
            "tokens_used": tokens_used,
            "language": language
        }

    def _detect_language(self, code: str) -> str:
        """プログラミング言語の簡易判定"""
        # キーワードベースの簡易判定
        if "def " in code or "import " in code:
            return "python"
        elif "function " in code or "const " in code or "let " in code:
            return "javascript"
        elif "public class" in code or "private " in code:
            return "java"
        elif "#include" in code:
            return "cpp"
        else:
            return "plaintext"

    def _build_prompt(self, code: str, style: str, language: str) -> str:
        """プロンプト生成"""
        if style == "review":
            return f"""
以下の{language}コードをレビューしてください。
改善点、バグ、セキュリティ問題、パフォーマンス問題を指摘してください。

```{language}
{code}
```
"""
        elif style == "explain":
            return f"""
以下の{language}コードを解説してください。
初心者にも分かるように、処理の流れと各部分の役割を説明してください。

```{language}
{code}
```
"""
        else:
            raise ValueError(f"不明なスタイル: {style}")

    async def _call_openai(self, api_key: str, prompt: str) -> tuple[str, int]:
        """OpenAI API呼び出し"""
        try:
            openai.api_key = api_key

            response = await openai.ChatCompletion.acreate(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": "あなたは優秀なコードレビュアーです。"},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=settings.OPENAI_MAX_TOKENS,
                temperature=0.7,
                timeout=settings.OPENAI_API_TIMEOUT
            )

            review_text = response.choices[0].message.content
            tokens_used = response.usage.total_tokens

            return review_text, tokens_used

        except Exception as e:
            logger.error(f"OpenAI API error: {str(e)}")
            raise
        finally:
            # APIキーをメモリから削除
            openai.api_key = None

    async def _save_session(
        self,
        user: User,
        code: str,
        review_text: str,
        model_name: str,
        language: str,
        tokens_used: int
    ):
        """セッション保存"""
        # セッション作成
        session = ChatSession(
            user_id=user.id,
            title=code.split('\n')[0][:100],  # 最初の行をタイトルに
            language=language
        )
        self.db.add(session)
        await self.db.flush()

        # メッセージ保存
        user_message = Message(
            chat_session_id=session.id,
            role="user",
            content=code,
            model_name=model_name
        )

        assistant_message = Message(
            chat_session_id=session.id,
            role="assistant",
            content=review_text,
            model_name=model_name,
            tokens_used=tokens_used
        )

        self.db.add(user_message)
        self.db.add(assistant_message)

        await self.db.commit()
```

---

## 💾 データベース開発

### Alembicマイグレーション

#### 初期化

```bash
# Alembic初期化（非同期テンプレート使用）
alembic init -t async alembic

# alembic.iniの設定
# sqlalchemy.url = postgresql+asyncpg://user:password@localhost/dbname
```

#### マイグレーションファイル作成

```python
# alembic/env.py
from logging.config import fileConfig
from sqlalchemy import pool
from sqlalchemy.ext.asyncio import async_engine_from_config
from alembic import context
import asyncio

# アプリケーションのモデルをインポート
from app.core.database import Base
from app.models import *  # 全モデルをインポート

config = context.config

# Alembicの設定
fileConfig(config.config_file_name)

# メタデータの設定
target_metadata = Base.metadata

def run_migrations_offline() -> None:
    """オフラインモードでのマイグレーション"""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()

def do_run_migrations(connection):
    """マイグレーション実行"""
    context.configure(connection=connection, target_metadata=target_metadata)

    with context.begin_transaction():
        context.run_migrations()

async def run_async_migrations():
    """非同期マイグレーション"""
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()

def run_migrations_online() -> None:
    """オンラインモードでのマイグレーション"""
    asyncio.run(run_async_migrations())

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

#### マイグレーション実行コマンド

```bash
# 新規マイグレーション作成
alembic revision --autogenerate -m "初期テーブル作成"

# マイグレーション適用
alembic upgrade head

# ロールバック（1つ前）
alembic downgrade -1

# 現在のリビジョン確認
alembic current

# 履歴確認
alembic history
```

### PostgreSQL命名規則

```python
# app/core/database.py に追加
from sqlalchemy import MetaData

# PostgreSQL用の命名規則
POSTGRES_INDEXES_NAMING_CONVENTION = {
    "ix": "%(column_0_label)s_idx",
    "uq": "%(table_name)s_%(column_0_name)s_key",
    "ck": "%(table_name)s_%(constraint_name)s_check",
    "fk": "%(table_name)s_%(column_0_name)s_fkey",
    "pk": "%(table_name)s_pkey",
}

metadata = MetaData(naming_convention=POSTGRES_INDEXES_NAMING_CONVENTION)

# Baseクラス更新
Base = declarative_base(metadata=metadata)
```

---

## 🏗 インフラストラクチャ

### Docker構成

#### docker-compose.yml（ローカル開発）

```yaml
version: '3.8'

services:
  # PostgreSQL
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: codereviewer
      POSTGRES_PASSWORD: localpassword
      POSTGRES_DB: codereviewer_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U codereviewer"]
      interval: 5s
      timeout: 5s
      retries: 5

  # バックエンド
  backend:
    build:
      context: ./apps/backend
      dockerfile: Dockerfile.dev
    environment:
      - DATABASE_URL=postgresql+asyncpg://codereviewer:localpassword@db:5432/codereviewer_db
      - ENVIRONMENT=development
    ports:
      - "8000:8000"
    volumes:
      - ./apps/backend:/app
    depends_on:
      db:
        condition: service_healthy
    command: uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

  # フロントエンド
  frontend:
    build:
      context: ./apps/frontend
      dockerfile: Dockerfile.dev
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:8000
    ports:
      - "3000:3000"
    volumes:
      - ./apps/frontend:/app
      - /app/node_modules
    command: npm run dev

  # Alembicマイグレーション
  migrate:
    build:
      context: ./apps/backend
      dockerfile: Dockerfile.dev
    environment:
      - DATABASE_URL=postgresql+asyncpg://codereviewer:localpassword@db:5432/codereviewer_db
    depends_on:
      db:
        condition: service_healthy
    command: alembic upgrade head

volumes:
  postgres_data:
```

### Terraform設定

#### ディレクトリ構成

```
infrastructure/terraform/
├── environments/
│   ├── dev/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── terraform.tfvars
│   └── prod/
│       ├── main.tf
│       ├── variables.tf
│       └── terraform.tfvars
├── modules/
│   ├── cloud_run/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── cloud_sql/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── kms/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   └── secret_manager/
│       ├── main.tf
│       ├── variables.tf
│       └── outputs.tf
└── backend.tf
```

#### メインのTerraform設定

```hcl
# infrastructure/terraform/environments/dev/main.tf
terraform {
  required_version = ">= 1.5.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }

  # GCSバックエンド（状態管理）
  backend "gcs" {
    bucket = "codereviewer-terraform-state"
    prefix = "dev"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# APIの有効化
resource "google_project_service" "required_apis" {
  for_each = toset([
    "run.googleapis.com",
    "sqladmin.googleapis.com",
    "secretmanager.googleapis.com",
    "cloudkms.googleapis.com",
  ])

  service            = each.key
  disable_on_destroy = false
}

# Cloud SQL
module "cloud_sql" {
  source = "../../modules/cloud_sql"

  project_id     = var.project_id
  region         = var.region
  instance_name  = "${var.app_name}-db-${var.environment}"
  database_name  = var.database_name

  # MVPは最小構成
  tier           = "db-f1-micro"
  disk_size      = 10
  disk_type      = "PD_SSD"

  # バックアップ設定（本番環境では必須）
  backup_enabled = var.environment == "production"

  depends_on = [google_project_service.required_apis]
}

# Secret Manager（DB接続情報）
module "secret_manager" {
  source = "../../modules/secret_manager"

  project_id = var.project_id

  secrets = {
    db_password = {
      secret_id = "${var.app_name}-db-password-${var.environment}"
      secret_data = module.cloud_sql.db_password
    }
    jwt_secret = {
      secret_id = "${var.app_name}-jwt-secret-${var.environment}"
      secret_data = random_password.jwt_secret.result
    }
  }

  depends_on = [google_project_service.required_apis]
}

# KMS（APIキー暗号化用）
module "kms" {
  source = "../../modules/kms"

  project_id   = var.project_id
  location     = var.region
  keyring_name = "${var.app_name}-keyring-${var.environment}"
  key_name     = "api-key-encryption"

  depends_on = [google_project_service.required_apis]
}

# Cloud Run（バックエンド）
module "cloud_run_backend" {
  source = "../../modules/cloud_run"

  project_id    = var.project_id
  region        = var.region
  service_name  = "${var.app_name}-backend-${var.environment}"
  image         = var.backend_image

  # 環境変数
  env_vars = {
    ENVIRONMENT     = var.environment
    DATABASE_URL    = module.cloud_sql.connection_string
    GCP_PROJECT_ID  = var.project_id
    GCP_LOCATION    = var.region
    GCP_KMS_KEYRING = module.kms.keyring_name
    GCP_KMS_KEY     = module.kms.key_name
  }

  # Secret Manager参照
  secrets = {
    JWT_SECRET = module.secret_manager.secret_ids["jwt_secret"]
    DB_PASSWORD = module.secret_manager.secret_ids["db_password"]
  }

  # リソース制限（MVPは最小構成）
  cpu    = "1"
  memory = "512Mi"

  # スケーリング
  min_instances = 0
  max_instances = var.environment == "production" ? 10 : 2

  # Cloud SQL接続
  cloud_sql_connections = [module.cloud_sql.connection_name]

  depends_on = [
    module.cloud_sql,
    module.secret_manager,
    module.kms
  ]
}

# Cloud Run（フロントエンド）
module "cloud_run_frontend" {
  source = "../../modules/cloud_run"

  project_id    = var.project_id
  region        = var.region
  service_name  = "${var.app_name}-frontend-${var.environment}"
  image         = var.frontend_image

  env_vars = {
    NEXT_PUBLIC_API_URL = module.cloud_run_backend.url
  }

  cpu    = "1"
  memory = "512Mi"

  min_instances = 0
  max_instances = var.environment == "production" ? 10 : 2
}

# JWTシークレット生成
resource "random_password" "jwt_secret" {
  length  = 32
  special = true
}
```

---

## 🔐 認証・セキュリティ実装

### JWT認証実装

```python
# app/core/security.py
from datetime import datetime, timedelta
from typing import Optional, Any
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def create_access_token(
    subject: str | Any, expires_delta: Optional[timedelta] = None
) -> str:
    """JWTアクセストークン生成（1時間有効）"""
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES  # 1時間
        )

    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "type": "access",
        "iat": datetime.utcnow()
    }

    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )

    return encoded_jwt

def create_refresh_token(
    subject: str | Any, expires_delta: Optional[timedelta] = None
) -> str:
    """JWTリフレッシュトークン生成（1週間有効）"""
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(
            minutes=settings.REFRESH_TOKEN_EXPIRE_MINUTES  # 1週間
        )

    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "type": "refresh",
        "iat": datetime.utcnow()
    }

    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )

    return encoded_jwt

def verify_token(token: str) -> Optional[str]:
    """JWTトークン検証"""
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )

        # 有効期限チェック
        if datetime.fromtimestamp(payload["exp"]) < datetime.utcnow():
            return None

        return payload.get("sub")

    except JWTError:
        return None
```

### Google Cloud KMS暗号化

```python
# app/services/kms_service.py
from google.cloud import kms
import base64
from typing import Optional
import logging

from app.core.config import settings

logger = logging.getLogger(__name__)

class KMSService:
    """Google Cloud KMS暗号化サービス"""

    def __init__(self):
        self.client = kms.KeyManagementServiceClient()
        self.key_path = self.client.crypto_key_path(
            settings.GCP_PROJECT_ID,
            settings.GCP_LOCATION,
            settings.GCP_KMS_KEYRING,
            settings.GCP_KMS_KEY
        )

    async def encrypt_api_key(self, plaintext: str) -> str:
        """
        APIキー暗号化

        Args:
            plaintext: 平文APIキー

        Returns:
            Base64エンコードされた暗号文
        """
        try:
            # UTF-8エンコード
            plaintext_bytes = plaintext.encode('utf-8')

            # KMS暗号化
            response = self.client.encrypt(
                request={
                    'name': self.key_path,
                    'plaintext': plaintext_bytes,
                }
            )

            # Base64エンコード
            ciphertext_base64 = base64.b64encode(response.ciphertext).decode('utf-8')

            return ciphertext_base64

        except Exception as e:
            logger.error(f"暗号化エラー: {str(e)}")
            raise

    async def decrypt_api_key(self, ciphertext_base64: str) -> str:
        """
        APIキー復号化

        Args:
            ciphertext_base64: Base64エンコードされた暗号文

        Returns:
            平文APIキー
        """
        try:
            # Base64デコード
            ciphertext = base64.b64decode(ciphertext_base64)

            # KMS復号化
            response = self.client.decrypt(
                request={
                    'name': self.key_path,
                    'ciphertext': ciphertext,
                }
            )

            # UTF-8デコード
            plaintext = response.plaintext.decode('utf-8')

            return plaintext

        except Exception as e:
            logger.error(f"復号化エラー: {str(e)}")
            raise
```

### レート制限実装

```python
# app/core/rate_limiter.py
from functools import wraps
from typing import Callable
from collections import defaultdict
from datetime import datetime, timedelta
import asyncio

from fastapi import HTTPException, status, Request

# IPアドレス別のリクエスト記録
request_counts = defaultdict(list)

def rate_limit(calls: int = 10, period: int = 60):
    """
    レート制限デコレーター

    Args:
        calls: 許可するリクエスト数
        period: 期間（秒）
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(request: Request, *args, **kwargs):
            # クライアントIP取得
            client_ip = request.client.host

            # 現在時刻
            now = datetime.now()

            # 期間外のリクエストを削除
            request_counts[client_ip] = [
                req_time for req_time in request_counts[client_ip]
                if req_time > now - timedelta(seconds=period)
            ]

            # レート制限チェック
            if len(request_counts[client_ip]) >= calls:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"レート制限超過: {calls}リクエスト/{period}秒"
                )

            # リクエスト記録
            request_counts[client_ip].append(now)

            # 元の関数実行
            return await func(request, *args, **kwargs)

        return wrapper
    return decorator
```

---

## 🛠 開発環境セットアップ

### 必要ツール

```bash
# Node.js 18+ (フロントエンド)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# pnpm（高速パッケージマネージャー）
npm install -g pnpm

# Python 3.11+ (バックエンド)
sudo apt update
sudo apt install python3.11 python3.11-venv python3-pip

# uv（Pythonパッケージマネージャー）
curl -LsSf https://astral.sh/uv/install.sh | sh

# Docker & Docker Compose
sudo apt install docker.io docker-compose

# Google Cloud SDK
echo "deb [signed-by=/usr/share/keyrings/cloud.google.gpg] https://packages.cloud.google.com/apt cloud-sdk main" | sudo tee -a /etc/apt/sources.list.d/google-cloud-sdk.list
curl https://packages.cloud.google.com/apt/doc/apt-key.gpg | sudo apt-key --keyring /usr/share/keyrings/cloud.google.gpg add -
sudo apt update && sudo apt install google-cloud-sdk

# Terraform
wget -O- https://apt.releases.hashicorp.com/gpg | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/hashicorp.list
sudo apt update && sudo apt install terraform
```

### プロジェクト初期化

```bash
# リポジトリクローン
git clone https://github.com/your-org/code-review-demo.git
cd code-review-demo

# pnpmワークスペース初期化
pnpm install

# 環境変数設定
cp .env.example .env
# .envファイルを編集

# Docker環境起動
docker-compose up -d

# DBマイグレーション実行
docker-compose run migrate

# フロントエンド起動（別ターミナル）
cd apps/frontend
pnpm dev

# バックエンド起動（別ターミナル）
cd apps/backend
uvicorn app.main:app --reload
```

---

## 🧪 テスト戦略

### バックエンドテスト

```python
# tests/conftest.py
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from typing import AsyncGenerator

from app.main import app
from app.core.database import Base, get_db

# テスト用データベース
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

@pytest.fixture
async def async_session() -> AsyncGenerator[AsyncSession, None]:
    """テスト用DBセッション"""
    engine = create_async_engine(TEST_DATABASE_URL, echo=True)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    AsyncSessionLocal = async_sessionmaker(
        engine, expire_on_commit=False
    )

    async with AsyncSessionLocal() as session:
        yield session

    await engine.dispose()

@pytest.fixture
async def client(async_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    """テスト用HTTPクライアント"""

    async def override_get_db():
        yield async_session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac

    app.dependency_overrides.clear()
```

### E2Eテスト（Playwright）

```typescript
// e2e/smoke/auth.spec.ts
import { test, expect } from '@playwright/test';

test.describe('認証フロー @smoke', () => {
  test('Google OAuth ログイン', async ({ page }) => {
    await page.goto('/new');

    // ログインボタンクリック
    await page.click('button:has-text("ログイン")');

    // Google OAuth画面（モック）
    await page.waitForURL(/accounts.google.com/);

    // 認証後のリダイレクト
    await page.waitForURL('/new');

    // ログイン状態の確認
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
  });
});
```

---

## 🚀 デプロイ戦略

### CI/CDパイプライン

```yaml
# .github/workflows/deploy.yml
name: Deploy to Cloud Run

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: pytest --cov=app --cov-fail-under=80
      - run: pnpm test:e2e:smoke

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Deploy to Cloud Run
        run: |
          gcloud run deploy backend \
            --image gcr.io/$PROJECT_ID/backend:$GITHUB_SHA \
            --region asia-northeast1
```

---

## 📝 まとめ

### 重要ポイント
- **シンプルさを優先** - MVP段階では複雑な実装は避ける
- **仕様書に忠実** - 文字数制限は入力フォーム（1,000/10,000文字）、プロンプト総量（20,000/50,000文字）で統一
- **セキュリティライブラリ活用** - 自作せずDOMPurify、@edge-csrf、Zod等を使用
- **コード品質** - Biome（JS/TS）、Ruff（Python）で自動化

### 技術スタック
- **Frontend**: Next.js 15, MUI v7, Monaco Editor, Biome
- **Backend**: FastAPI, SQLAlchemy 2.0, Alembic, Ruff
- **Security**: DOMPurify, @edge-csrf/nextjs, Zod, passlib, slowapi
- **Infra**: GCP Cloud Run, Cloud SQL, KMS, Terraform

### ページ構成
- `/new` - 新規コードレビューページ（メイン）
- `/history` - 履歴一覧ページ（20件ずつページネーション）
- `/history/[id]` - 過去のレビュー詳細ページ（/newと同じUI）
- `/settings` - 設定ページ（APIキー、プロフィール）