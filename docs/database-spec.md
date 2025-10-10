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

![ER図](assets/images/ERD.png)

---

## 📋 テーブル設計

テーブル詳細はER図を参照してください。以下、主要テーブルの説明のみ記載します。

### 主要テーブル概要

**1. users**
- ユーザーの基本情報を管理
- Google認証時に取得した情報（email, name, image）を保存
- OpenAI APIキーを暗号化して保存（`openai_api_key_encrypted`カラム）
- NextAuth.jsのJWTセッション戦略を使用（OAuth連携情報はDBに保存しない）

**2. chat_sessions**
- チャットセッション（レビューの単位）を管理
- ユーザーごとの履歴管理
- プログラミング言語別のフィルタリングに対応
- 適用したコーディングルールを記録（`coding_rule_id`）

> 📖 **処理フロー仕様書**: セッションの作成タイミングとデータベース保存パターンについては、[処理フロー仕様書](processing-flow-spec.md)を参照してください。

**3. messages**
- 個々のメッセージ（コード入力とレビュー結果）を管理
- role: 'user'（ユーザーが入力したコード）、'assistant'（LLMが生成したレビュー）
- model_name: 使用したLLMモデル（TinySwallow-1.5B / gpt-4o）
- tokens_used: コスト計算や統計分析に使用

**4. coding_rules**
- ユーザーごとのコーディングルールを管理
- ルール名で識別し、レビュー時にドロップダウンから選択して適用
- is_active: アクティブ/非アクティブフラグ（デフォルト: true）

---

### テーブルの詳細カラム

#### usersテーブル

| カラム名 | データ型 | NULL可否 | 説明 |
|---------|---------|---------|------|
| `id` | UUID | PK | 主キー |
| `email` | VARCHAR(255) | NOT NULL, UK | ユーザーのメールアドレス（一意） |
| `name` | VARCHAR(255) | NULL | ユーザー名 |
| `image` | TEXT | NULL | プロフィール画像URL |
| `openai_api_key_encrypted` | TEXT | NULL | Google Cloud KMSで暗号化されたOpenAI APIキー（Base64エンコード） |
| `created_at` | TIMESTAMP | NOT NULL | 作成日時（デフォルト: CURRENT_TIMESTAMP） |
| `updated_at` | TIMESTAMP | NOT NULL | 更新日時（デフォルト: CURRENT_TIMESTAMP） |
| `deleted_at` | TIMESTAMP | NULL | 削除日時（ソフトデリート） |

**制約**:
- `email`は有効なメールアドレス形式（CHECK制約）
- `email`はシステム全体で一意（UNIQUE制約）

**セキュリティ**:
- APIキー暗号化方式: Google Cloud KMS (対称暗号)
- 平文のキーは保存しない
- 暗号化キーはKMS内部に隔離
- アクセス権限: Cloud Runのサービスアカウントのみ

---

#### chat_sessionsテーブル

| カラム名 | データ型 | NULL可否 | 説明 |
|---------|---------|---------|------|
| `id` | UUID | PK | 主キー |
| `user_id` | UUID | FK, NOT NULL | ユーザーID（usersテーブルへの外部キー） |
| `coding_rule_id` | UUID | FK, NULL | 適用したコーディングルールID（coding_rulesテーブルへの外部キー） |
| `title` | VARCHAR(500) | NULL | セッションタイトル（コードの最初の行から自動生成） |
| `language` | VARCHAR(50) | NULL | プログラミング言語（例: 'python', 'javascript', 'java'） |
| `created_at` | TIMESTAMP | NOT NULL | 作成日時（デフォルト: CURRENT_TIMESTAMP） |
| `updated_at` | TIMESTAMP | NOT NULL | 更新日時（デフォルト: CURRENT_TIMESTAMP） |
| `deleted_at` | TIMESTAMP | NULL | 削除日時（ソフトデリート） |

**制約**:
- `user_id`はusersテーブルに存在する必要がある（FK制約）
- `coding_rule_id`はcoding_rulesテーブルに存在するか、NULLである必要がある（FK制約）
- ユーザー削除時はCASCADE削除
- コーディングルール削除時はSET NULL

---

#### messagesテーブル

| カラム名 | データ型 | NULL可否 | 説明 |
|---------|---------|---------|------|
| `id` | UUID | PK | 主キー |
| `chat_session_id` | UUID | FK, NOT NULL | チャットセッションID（chat_sessionsテーブルへの外部キー） |
| `role` | VARCHAR(20) | NOT NULL | メッセージの役割（'user' または 'assistant'） |
| `content` | TEXT | NOT NULL | メッセージ内容（コードまたはレビュー、最大20,000文字） |
| `model_name` | VARCHAR(50) | NULL | 使用したLLMモデル（'tinyswallow' または 'gpt-4o'） |
| `tokens_used` | INTEGER | NULL | 使用したトークン数（GPT-4oの場合のみ記録） |
| `created_at` | TIMESTAMP | NOT NULL | 作成日時（デフォルト: CURRENT_TIMESTAMP） |
| `updated_at` | TIMESTAMP | NOT NULL | 更新日時（デフォルト: CURRENT_TIMESTAMP） |
| `deleted_at` | TIMESTAMP | NULL | 削除日時（ソフトデリート） |

**制約**:
- `chat_session_id`はchat_sessionsテーブルに存在する必要がある（FK制約）
- `role`は'user'または'assistant'のみ許可（CHECK制約）
- `model_name`は'tinyswallow'または'gpt-4o'のみ許可（CHECK制約）
- `tokens_used`は0以上の値のみ許可（CHECK制約）
- セッション削除時はCASCADE削除

---

#### coding_rulesテーブル

| カラム名 | データ型 | NULL可否 | 説明 |
|---------|---------|---------|------|
| `id` | UUID | PK | 主キー |
| `user_id` | UUID | FK, NOT NULL | ユーザーID（usersテーブルへの外部キー） |
| `rule_name` | VARCHAR(255) | NOT NULL | ルール名（例: "Pythonバックエンド用", "React TypeScript規約"） |
| `rule_content` | TEXT | NOT NULL | コーディングルールの詳細内容（最大10,000文字） |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | アクティブ/非アクティブフラグ |
| `created_at` | TIMESTAMP | NOT NULL | 作成日時（デフォルト: CURRENT_TIMESTAMP） |
| `updated_at` | TIMESTAMP | NOT NULL | 更新日時（デフォルト: CURRENT_TIMESTAMP） |
| `deleted_at` | TIMESTAMP | NULL | 削除日時（ソフトデリート） |

**制約**:
- `user_id`はusersテーブルに存在する必要がある（FK制約）
- `rule_name`はユーザーごとに一意（UNIQUE制約: user_id + rule_name）
- `rule_content`は最大10,000文字まで（CHECK制約）
- ユーザー削除時はCASCADE削除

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

**messagesテーブル**:
- `idx_messages_session_id` (chat_session_id) - FK、セッション内メッセージ取得
- `idx_messages_session_created` (chat_session_id, created_at ASC) - メッセージの時系列表示

**coding_rulesテーブル**:
- `idx_coding_rules_user_id` (user_id) - FK、ユーザー別ルール取得
- `idx_coding_rules_user_active` (user_id, is_active) - アクティブルールのフィルタリング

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

**teams テーブル**
- 目的: チーム機能
- メリット: 複数ユーザーでの履歴共有
- コーディングルールのチーム管理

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
| chat_sessions | users | CASCADE |
| chat_sessions | coding_rules | SET NULL |
| messages | chat_sessions | CASCADE |
| coding_rules | users | CASCADE |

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

