# データベース仕様書

## 📋 目次

- [概要](#概要)
- [なぜPostgreSQLを選択したか](#なぜpostgresqlを選択したか)
- [ER図](#er図)
- [テーブル設計](#テーブル設計)
- [インデックス戦略](#インデックス戦略)
- [パフォーマンス最適化](#パフォーマンス最適化)
- [将来の拡張](#将来の拡張)
- [データ整合性](#データ整合性)
- [命名規則](#命名規則)
- [マイグレーション履歴](#マイグレーション履歴)

---

## 📊 概要

### データベース基本情報

| 項目 | 値 |
|-----|---|
| **DBMS** | PostgreSQL 15 |
| **文字コード** | UTF-8 |
| **タイムゾーン** | UTC |

### 設計方針

- **正規化**: 第3正規形（3NF）
- **命名規則**: スネークケース（snake_case）
- **主キー**: UUID v4
- **タイムスタンプ**: 全テーブルに `created_at`, `updated_at`
- **削除**: ソフトデリート（`deleted_at`）

---

## 🤔 なぜPostgreSQLを選択したか

### RDB（PostgreSQL）を選択した理由

#### 1. 小規模アプリケーションに適している

**想定規模**:
- ユーザー数: 最大100人
- データ量:
  - ユーザー: ~100行
  - チャットセッション: ~1,000行
  - メッセージ: ~10,000行
  - コード履歴: ~20,000行
- 月間リクエスト: ~100件

**判断**:
- この規模では**JOINのパフォーマンス問題は発生しない**
- PostgreSQL単体で十分な性能を発揮
- 複雑な最適化やシャーディングは不要

#### 2. リレーショナルな性質

**データの関係性が明確**:
- ユーザー → チャットセッション: 1対多
- チャットセッション → メッセージ: 1対多
- チャットセッション → コード: 1対多
- ユーザー → カスタムレビュー観点: 1対多

**RDBが最適な理由**:
- このような明確なリレーションシップはRDBで自然に表現可能
- JOINによる柔軟なクエリ実行
- SQLの豊富な集計・分析機能

---

## 🗂 ER図

```mermaid
erDiagram
    users ||--o{ chat_sessions : has
    users ||--o{ user_custom_perspectives : has
    chat_sessions ||--o{ messages : contains

    users {
        uuid id PK
        varchar email UK
        varchar name
        text image
        text openai_api_key_encrypted
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    chat_sessions {
        uuid id PK
        uuid user_id FK
        varchar title
        varchar language
        varchar model
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    messages {
        uuid id PK
        uuid chat_session_id FK
        varchar role
        text content
        text code
        varchar language
        varchar review_perspective
        varchar model_name
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    user_custom_perspectives {
        uuid id PK
        uuid user_id FK
        varchar title
        text prompt
        integer display_order
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
```

**注記**:
- ChatSessionが削除されると、紐づくMessageも自動的にソフトデリートされる（カスケード処理）
- 全テーブルに`created_at`、`updated_at`、`deleted_at`（ソフトデリート用）を実装

---

## 📋 テーブル設計

### 主要テーブル概要

**1. users**
- ユーザーの基本情報を管理
- Google認証時に取得した情報（email, name, image）を保存
- OpenAI APIキーを`openai_api_key_encrypted`カラムに保存
  - **ローカル環境（MVP）**: 平文で保存（暗号化なし）
  - **デプロイ環境（本番）**: Google Cloud KMSで暗号化して保存
- NextAuth.jsのJWTセッション戦略を使用（OAuth連携情報はDBに保存しない）

**2. chat_sessions**
- チャットセッション（レビューの単位）を管理
- ユーザーごとの履歴管理
- タイトルは最初のユーザー質問の先頭50文字
- language/modelは最新のassistantメッセージと同期

**3. messages**
- 個々のメッセージ（ユーザー入力とAIレスポンス）を管理
- role: 'user'（ユーザーの質問）、'assistant'（AIのレビュー結果）
- content: user=ユーザーの質問、assistant=Markdownレスポンス
- code: user=originalCode、assistant=improvedCode
- language: 各メッセージごとの言語設定
- review_perspective: 使用したレビュー観点（Phase 13で実装）
- model_name: 使用したLLMモデル（TinySwallow-1.5B / GPT-4o）

**4. user_custom_perspectives（新規）**
- ユーザーごとのカスタムレビュー観点
- title: ドロップダウン表示用（最大10文字）
- prompt: カスタムプロンプト（最大1000文字）
- 最大3個まで登録可能

---

### テーブルの詳細カラム

#### usersテーブル

| カラム名 | データ型 | NULL可否 | 説明 |
|---------|---------|---------|------|
| `id` | UUID | PK | 主キー |
| `email` | VARCHAR(255) | NOT NULL, UK | ユーザーのメールアドレス（一意） |
| `name` | VARCHAR(255) | NULL | ユーザー名 |
| `image` | TEXT | NULL | プロフィール画像URL |
| `openai_api_key_encrypted` | TEXT | NULL | OpenAI APIキー |
| `created_at` | TIMESTAMP | NOT NULL | 作成日時 |
| `updated_at` | TIMESTAMP | NOT NULL | 更新日時 |
| `deleted_at` | TIMESTAMP | NULL | 削除日時（ソフトデリート） |

---

#### chat_sessionsテーブル

| カラム名 | データ型 | NULL可否 | 説明 |
|---------|---------|---------|------|
| `id` | UUID | PK | 主キー |
| `user_id` | UUID | FK, NOT NULL | ユーザーID |
| `title` | VARCHAR(50) | NULL | セッションタイトル（ユーザー質問の先頭50文字） |
| `language` | VARCHAR(50) | NULL | プログラミング言語（最新assistantメッセージと同期） |
| `model` | VARCHAR(50) | NULL | 使用モデル（最新assistantメッセージと同期） |
| `created_at` | TIMESTAMP | NOT NULL | 作成日時 |
| `updated_at` | TIMESTAMP | NOT NULL | 更新日時 |
| `deleted_at` | TIMESTAMP | NULL | 削除日時 |

---

#### messagesテーブル

| カラム名 | データ型 | NULL可否 | 説明 |
|---------|---------|---------|------|
| `id` | UUID | PK | 主キー |
| `chat_session_id` | UUID | FK, NOT NULL | チャットセッションID |
| `role` | VARCHAR(20) | NOT NULL | 'user' または 'assistant' |
| `content` | TEXT | NOT NULL | user: ユーザーの質問 / assistant: Markdownレスポンス |
| `code` | TEXT | NULL | user: originalCode / assistant: improvedCode |
| `language` | VARCHAR(50) | NULL | 各メッセージの言語設定 |
| `review_perspective` | VARCHAR(100) | NULL | レビュー観点（Phase 13で実装） |
| `model_name` | VARCHAR(50) | NULL | 使用モデル（assistantのみ） |
| `created_at` | TIMESTAMP WITH TIME ZONE | NOT NULL | 作成日時（UTC）<br>デフォルト: now() |
| `updated_at` | TIMESTAMP WITH TIME ZONE | NOT NULL | 更新日時（UTC）<br>デフォルト: now()<br>自動更新: あり |
| `deleted_at` | TIMESTAMP WITH TIME ZONE | NULL | 削除日時（ソフトデリート）<br>NULL: 未削除<br>監査証跡として保持 |

**制約**:
- `role`は'user'または'assistant'のみ（CHECK制約）
- セッション削除時はCASCADE削除（ソフトデリート含む）

**Phase 12での変更点**:
- ✅ `code` TEXT を追加（user: originalCode / assistant: improvedCode）
- ✅ `language` VARCHAR(50) を追加
- ❌ `original_code` TEXT を削除
- ❌ `improved_code` TEXT を削除
- ❌ `tokens_used` INTEGER を削除

---

#### user_custom_perspectivesテーブル（新規）

| カラム名 | データ型 | NULL可否 | 説明 |
|---------|---------|---------|------|
| `id` | UUID | PK | 主キー |
| `user_id` | UUID | FK, NOT NULL | ユーザーID |
| `title` | VARCHAR(10) | NOT NULL | 観点名（最大10文字） |
| `prompt` | TEXT | NOT NULL | カスタムプロンプト（最大1000文字） |
| `display_order` | INTEGER | DEFAULT 0 | 表示順 |
| `is_active` | BOOLEAN | DEFAULT true | 有効フラグ |
| `created_at` | TIMESTAMP | NOT NULL | 作成日時 |
| `updated_at` | TIMESTAMP | NOT NULL | 更新日時 |

**制約**:
- `(user_id, title)`の組み合わせは一意（UNIQUE制約）
- ユーザー削除時はCASCADE削除
- 1ユーザーあたり最大3個まで（アプリケーション層で制御）

---

## 🔍 インデックス戦略

### 基本方針

- **外部キー**: 全てのFKカラムに自動作成
- **検索頻度の高いカラム**: email、created_atなど
- **複合インデックス**: ユーザー別データ取得（user_id + created_at）

### 主要インデックス

**usersテーブル**:
- `idx_users_email` (email) - ログイン時のユーザー検索

**chat_sessionsテーブル**:
- `idx_chat_sessions_user_id` (user_id) - FK、ユーザー別セッション取得
- `idx_chat_sessions_user_created` (user_id, created_at DESC) - 履歴一覧の日時ソート
- `idx_chat_sessions_model` (model) - モデルでのフィルタリング
- `idx_chat_sessions_language` (language) - 言語でのフィルタリング

**messagesテーブル**:
- `idx_messages_session_id` (chat_session_id) - FK、セッション内メッセージ取得
- `idx_messages_session_created` (chat_session_id, created_at ASC) - メッセージの時系列表示
- `idx_messages_session_role` (chat_session_id, role) - ユーザー/AIメッセージの絞り込み
- `idx_messages_deleted_at` (deleted_at) - ソフトデリート除外クエリ高速化
- `idx_messages_created_at` (created_at) - 時系列ソート高速化

**user_custom_perspectivesテーブル**:
- `idx_custom_perspectives_user_id` (user_id) - FK、ユーザー別観点取得
- `idx_custom_perspectives_user_active` (user_id, is_active, display_order) - 有効な観点の順序取得

---

## ⚡ パフォーマンス最適化

### 基本方針

- **SELECT文**: 必要なカラムのみ指定、`SELECT *` は避ける
- **JOINの最小化**: 必要な場合のみ使用
- **N+1問題の回避**: 1回のJOINで必要なデータを取得
- **ページネーション**: LIMIT/OFFSETで適切に分割
- **接続プール**: PgBouncerで接続管理（本番環境）
- **定期Vacuum**: ストレージ効率化のため自動実行

### メッセージデータの最適化

- 最新のcodeをセッションレベルでキャッシュ（user: originalCode / assistant: improvedCode）
- コード履歴は各メッセージに保存し、時系列で追跡
- 古いセッションの自動アーカイブ（将来実装）

---

## 🔮 将来の拡張

### 本番環境で追加する機能

#### データベースレベル

**1. Read Replica（読み取りレプリカ）**
- 目的: 読み取り負荷の分散
- 効果: 書き込みはマスター、読み取りはレプリカで処理

**2. Connection Pooling（接続プール）**
- 目的: 接続確立のオーバーヘッド削減
- ツール: PgBouncer

**3. Point-in-Time Recovery (PITR)**
- 目的: 任意時点へのデータ復旧
- 効果: データ損失リスクの最小化

**4. Row Level Security (RLS)**
- 目的: データベース行レベルでのアクセス制御
- 効果: アプリケーション層のバグがあっても、DB層で他ユーザーのデータへのアクセスを防止

---

### 将来追加するテーブル

#### Phase 2: 機能拡張

**code_reviews テーブル**
- 目的: レビュー結果の構造化保存
- メリット: 詳細な分析、統計機能

**review_comments テーブル**
- 目的: 行単位のコメント管理
- メリット: 差分の部分適用機能

**team_perspectives テーブル**
- 目的: チーム共通のレビュー観点
- メリット: チーム全体の品質基準統一

---

## 🛡️ データ整合性

### 外部キー制約

| 子テーブル | 親テーブル | 削除時の動作 |
|-----------|-----------|-------------|
| chat_sessions | users | CASCADE |
| messages | chat_sessions | CASCADE |
| user_custom_perspectives | users | CASCADE |

### CASCADE DELETEの利点

- データ一貫性を自動保証
- 孤立レコード防止
- アプリケーションロジックの簡潔化

### ソフトデリートカスケード処理

**ChatSession削除時の動作**:
- ChatSessionが削除（`deleted_at`設定）されると、紐づく全てのMessageも自動的にソフトデリートされる
- 実装: `/backend/app/api/v1/sessions/router.py`の`delete_session`エンドポイント
- 処理フロー:
  1. セッションの`deleted_at`を現在時刻に設定
  2. `UPDATE messages SET deleted_at = now() WHERE chat_session_id = ? AND deleted_at IS NULL`を実行
  3. データ整合性を保証

**メリット**:
- 親子関係の整合性が保たれる
- 削除済みセッションのメッセージがクエリ結果に含まれない
- 監査証跡として全データを保持
- 必要に応じて削除データの復元が可能

---

## 📏 命名規則

### テーブル名
- 複数形のスネークケース（例: `users`, `chat_sessions`）

### カラム名
- スネークケース（例: `created_at`, `user_id`）

### インデックス名
- `idx_<テーブル名>_<カラム名>`（例: `idx_users_email`）

### 制約名
- FK: `fk_<子テーブル>_<親テーブル>`
- UK: `uk_<テーブル>_<カラム>`
- CK: `ck_<テーブル>_<カラム>`

---

## 📝 マイグレーション履歴

### 2025-10-30: タイムスタンプとタイトル長制限の追加
**マイグレーションID**: `36392cb7328a`

**変更内容**:
1. `messages`テーブルに`updated_at`, `deleted_at`カラムを追加
2. `chat_sessions.title`を`VARCHAR(200)`から`VARCHAR(50)`に変更
3. ソフトデリートカスケード処理を実装

**影響**:
- 既存データ: titleが50文字を超えるデータは切り詰められる（実際には0件）
- 新規カラム: `updated_at`は`now()`で初期化、`deleted_at`はNULL

**適用コマンド**:
```bash
alembic upgrade head
```

**ロールバックコマンド**:
```bash
alembic downgrade -1
```

---
