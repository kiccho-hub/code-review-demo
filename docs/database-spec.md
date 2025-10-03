# データベース仕様書

## 📋 目次

- [概要](#概要)
- [なぜPostgreSQLを選択したか](#なぜpostgresqlを選択したか)
- [ER図](#er図)
- [テーブル設計](#テーブル設計)
- [インデックス戦略](#インデックス戦略)
- [パフォーマンス最適化](#パフォーマンス最適化)
- [将来の拡張](#将来の拡張)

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
- 月間リクエスト: ~100件

**判断**:
- この規模では**JOINのパフォーマンス問題は発生しない**
- PostgreSQL単体で十分な性能を発揮
- 複雑な最適化やシャーディングは不要

#### 2. リレーショナルな性質

**データの関係性が明確**:
- ユーザー → チャットセッション: 1対多
- チャットセッション → メッセージ: 1対多
- ユーザー → アカウント: 1対多

**RDBが最適な理由**:
- このような明確なリレーションシップはRDBで自然に表現可能
- JOINによる柔軟なクエリ実行
- SQLの豊富な集計・分析機能

---

## 🗂 ER図

![ER図](assets/images/database-erd.png)

---

## 📋 テーブル設計

### 1. users テーブル

ユーザーの基本情報を管理。Google OAuthから取得した情報をデフォルトデータとして保存。

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---------|-----|------|-----------|------|
| id | UUID | NOT NULL | uuid_generate_v4() | 主キー |
| email | VARCHAR(255) | NOT NULL | - | メールアドレス（UNIQUE） |
| name | VARCHAR(255) | NULL | - | ユーザー名 |
| image | TEXT | NULL | - | プロフィール画像URL |
| created_at | TIMESTAMP | NOT NULL | CURRENT_TIMESTAMP | 作成日時 |
| updated_at | TIMESTAMP | NOT NULL | CURRENT_TIMESTAMP | 更新日時 |
| deleted_at | TIMESTAMP | NULL | - | 削除日時（ソフトデリート） |

**インデックス:**
- PRIMARY KEY (id)
- UNIQUE INDEX (email)

---

### 2. accounts テーブル

OAuth連携情報を管理（Google認証を採用のため追加。本来的には企業でのユースを考えると内部用Keycloakサーバーの仕様がいいと思う。その場合、このテーブルは削除可能。今回は開発コストの観点からGoogle認証を採用のため追加）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---------|-----|------|-----------|------|
| id | UUID | NOT NULL | uuid_generate_v4() | 主キー |
| user_id | UUID | NOT NULL | - | ユーザーID |
| provider | VARCHAR(50) | NOT NULL | - | プロバイダー名（google等） |
| provider_account_id | VARCHAR(255) | NOT NULL | - | プロバイダー側のアカウントID |
| access_token | TEXT | NULL | - | アクセストークン |
| refresh_token | TEXT | NULL | - | リフレッシュトークン |
| expires_at | BIGINT | NULL | - | トークン有効期限 |
| created_at | TIMESTAMP | NOT NULL | CURRENT_TIMESTAMP | 作成日時 |
| updated_at | TIMESTAMP | NOT NULL | CURRENT_TIMESTAMP | 更新日時 |

**インデックス:**
- PRIMARY KEY (id)
- UNIQUE INDEX (provider, provider_account_id)
- INDEX (user_id)

**外部キー制約:**
- user_id → users.id (ON DELETE CASCADE)

**備考:**
- OAuth認証を使用する場合は必須
- GoogleアカウントとアプリユーザーIDの紐付け
- 将来的に複数の外部プロバイダー対応可能（GitHub等）

---

### 3. chat_sessions テーブル

チャットセッション（レビューの単位）を管理。

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---------|-----|------|-----------|------|
| id | UUID | NOT NULL | uuid_generate_v4() | 主キー |
| user_id | UUID | NOT NULL | - | ユーザーID |
| title | VARCHAR(255) | NULL | - | セッションタイトル |
| language | VARCHAR(50) | NULL | - | プログラミング言語 |
| created_at | TIMESTAMP | NOT NULL | CURRENT_TIMESTAMP | 作成日時 |
| updated_at | TIMESTAMP | NOT NULL | CURRENT_TIMESTAMP | 更新日時 |
| deleted_at | TIMESTAMP | NULL | - | 削除日時（ソフトデリート） |

**インデックス:**
- PRIMARY KEY (id)
- INDEX (user_id, deleted_at, created_at DESC) - 複合インデックス
- INDEX (created_at)

**外部キー制約:**
- user_id → users.id (ON DELETE CASCADE)

**備考:**
- titleは最初のコードの1行目またはユーザー指定の名前
- languageはシンタックスハイライトやフィルタリングに使用
- 履歴リストは最新10件をサーバーサイドでフェッチ

---

### 4. messages テーブル

個々のメッセージ（コード入力とレビュー結果）を管理。

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---------|-----|------|-----------|------|
| id | UUID | NOT NULL | uuid_generate_v4() | 主キー |
| chat_session_id | UUID | NOT NULL | - | チャットセッションID |
| role | VARCHAR(20) | NOT NULL | - | 送信者（user/assistant） |
| content | TEXT | NOT NULL | - | メッセージ内容 |
| model_name | VARCHAR(50) | NULL | - | 使用モデル名 |
| tokens_used | INTEGER | NULL | - | 使用トークン数 |
| created_at | TIMESTAMP | NOT NULL | CURRENT_TIMESTAMP | 作成日時 |

**インデックス:**
- PRIMARY KEY (id)
- INDEX (chat_session_id, created_at)
- INDEX (role)

**外部キー制約:**
- chat_session_id → chat_sessions.id (ON DELETE CASCADE)

**備考:**
- role: 'user'（ユーザーが入力したコード）、'assistant'（LLMが生成したレビュー）
- content: マークダウン形式で保存
- model_name: 'TinySwallow-1.5B' / 'gpt-4o'（モデルの追加に対応。ユースケース次第ではModelsテーブルを配置しても良い。今回はデモのためスキップ）
- tokens_used: コスト計算や統計分析に使用（オプショナル）

---

## ⚡ パフォーマンス最適化

### 基本方針

- **SELECT文**: 必要なカラムのみ指定、`SELECT *` は避ける
- **JOINの最小化**: 必要な場合のみ使用
- **N+1問題の回避**: 1回のJOINで必要なデータを取得
- **ページネーション**: LIMIT/OFFSETで適切に分割
- **接続プール**: PgBouncerで接続管理（本番環境）
- **定期Vacuum**: ストレージ効率化のため自動実行

---

## 🔮 将来の拡張と本番環境仕様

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

**4. High Availability (HA) 構成**
- 目的: 自動フェイルオーバー
- 効果: 可用性の向上

**5. Materialized View（マテリアライズドビュー）**
- 目的: 統計データの事前計算（DBレベルで分析データを提供するかはユースケース次第）
- 用途: ダッシュボード、レポート生成

**6. Row Level Security (RLS)**
- 目的: データベース行レベルでのアクセス制御
- 効果: アプリケーション層のバグがあっても、DB層で他ユーザーのデータへのアクセスを防止

---

### 将来追加するテーブル

#### Phase 1: セキュリティ強化

**sessions テーブル**
- 目的: NextAuth.js DBセッション戦略
- メリット: セッション強制無効化、複数デバイス管理

#### Phase 2: 機能拡張

**shared_sessions テーブル**
- 目的: セッション共有機能
- メリット: チーム協業、ナレッジ共有

**prompt_templates テーブル**
- 目的: カスタムプロンプト保存
- メリット: 効率化、ベストプラクティス共有

**review_configurations テーブル**
- 目的: コードレビュー特化設定
- メリット: チーム固有ルール適用、レビュートーン調整

**feedback テーブル**
- 目的: レビュー評価
- メリット: LLM品質改善データ

**teams テーブル**
- 目的: チーム機能
- メリット: 複数ユーザーでの履歴共有

---

### スケールアップ戦略

パフォーマンスを見ながら順次以下のような機能追加を実施を検討：

- Read Replica追加
- Connection Pooling
- Indexing最適化
- スペックアップ
- NoSQLへの部分移行（履歴データなど）

---

## 🛡️ データ整合性

### 外部キー制約

| 子テーブル | 親テーブル | 削除時の動作 |
|-----------|-----------|-------------|
| accounts | users | CASCADE |
| chat_sessions | users | CASCADE |
| messages | chat_sessions | CASCADE |

### CASCADE DELETEの利点

- データ一貫性を自動保証
- 孤立レコード防止
- アプリケーションロジックの簡潔化

### 本番環境

- CASCADE DELETEまたはバッチ処理で関連データも削除
- 定期クリーンアップジョブ（削除から30日後に物理削除）
- 本番環境のデータ保持期間はポリシーに沿って設定（1年等）

---

## 📏 命名規則

### テーブル名

- 小文字、スネークケース、複数形（`users`, `messages`）

### カラム名

- 小文字、スネークケース
- 主キー: `id`
- 外部キー: `{テーブル名}_id`
- タイムスタンプ: `created_at`, `updated_at`, `deleted_at`

### インデックス名

- 単一: `idx_{テーブル名}_{カラム名}`
- 複合: `idx_{テーブル名}_{カラム1}_{カラム2}`

---

## 🔧 マイグレーション

### Alembicの使用

```bash
# 新規マイグレーション作成
alembic revision --autogenerate -m "Add users table"

# マイグレーション実行
alembic upgrade head

# ロールバック
alembic downgrade -1
```

### マイグレーション方針

- DDL変更は必ずマイグレーションで管理
- 本番環境では必ずバックアップ取得後に実行
- ダウンタイムが発生する変更は段階的に実施

