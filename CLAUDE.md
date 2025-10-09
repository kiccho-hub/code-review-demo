# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

**デュアルLLM対応AIコードレビューアプリケーション**：オンデバイスTinySwallow-1.5B（WebAssembly）とクラウドベースOpenAI GPT-4oの両方をサポート。商談用MVPデモとして設計され、最大100ユーザー、月間約100リクエストを想定。

**リポジトリ**: https://github.com/kiccho-hub/code-review-demo

**現在の開発状態**: 設計・仕様策定フェーズ（実装コード未作成）
- ✅ 完成: README、機能仕様、DB仕様、セキュリティ仕様、デザイン仕様、インフラ仕様、テスト仕様
- ⏳ 未実装: フロントエンド、バックエンド、Terraformコード

## アーキテクチャ

### フロントエンド（Next.js 14）
- **フレームワーク**: Next.js 14（App Router、Server Components）
- **UIライブラリ**: Material-UI v5 + styled-components
- **コードエディタ**: Monaco Editor（VS Code同等）
- **認証**: NextAuth.js（Google OAuth 2.0 + JWTセッション戦略）
- **LLM統合**:
  - TinySwallow-1.5BはWebAssembly経由でブラウザ内実行
  - GPT-4oはバックエンドプロキシ経由でアクセス（フロントエンドから直接呼び出さない）

### バックエンド（FastAPI）
- **フレームワーク**: FastAPI 0.104+
- **ORM**: SQLAlchemy 2.0+
- **マイグレーション**: Alembic
- **データベース**: PostgreSQL 15（Cloud SQL）
- **認証**: python-joseによるJWT検証
- **LLMプロキシ**: ユーザーの暗号化APIキーを使用してOpenAI APIを代理呼び出し

### インフラ（GCP）
- **ホスティング**: Cloud Run（サーバーレスコンテナ）
- **データベース**: Cloud SQL（PostgreSQL 15）
- **シークレット管理**: Secret Manager
- **暗号化**: Cloud KMS（APIキー暗号化、AES-256-GCM）
- **IaC**: Terraform（予定）

## 重要なアーキテクチャ設計判断

### 1. デュアルLLM戦略

**TinySwallow-1.5B（オンデバイス）**:
- ブラウザ上で動作（WebAssembly）
- オフライン対応
- APIコストゼロ
- 用途: 機密コード、オフライン環境、頻繁なレビュー

**GPT-4o（クラウド）**:
- ユーザー自身のAPIキー経由でアクセス
- 最新知識
- 高度な推論能力
- 用途: 最新技術、複雑な分析、重要な判断

### 2. 認証とセッション管理

**戦略**: JWT専用（データベースセッションなし）
- JWTをHTTP-only Cookieに保存（アクセストークン7日、リフレッシュトークン30日）
- Google OAuthは認証のみ（Google APIの利用なし）
- OAuthトークンはデータベースに保存しない
- ユーザー基本情報（email、name、image）のみ永続化

**理由**: サーバーレス環境に最適、スケーラブル、セキュリティリスク低減

### 3. APIキーセキュリティ（最重要）

**ユーザーのOpenAI APIキーは絶対に平文保存しない**:

1. **登録・更新フロー**:
   - フロントエンドが平文キーをHTTPS経由で送信
   - バックエンドで即座にGoogle Cloud KMSで暗号化
   - 暗号文（Base64エンコード）を`users.openai_api_key_encrypted`に保存
   - 平文はログにも永続ストレージにも記録しない

2. **使用フロー（バックエンドプロキシパターン）**:
   - フロントエンドはユーザー認証トークン + メッセージのみ送信
   - バックエンドがDBから暗号化キーを取得
   - KMSでキーを復号化してサーバーメモリに一時展開
   - バックエンドが復号化キーでOpenAI APIを呼び出し
   - 処理完了後、キーをメモリから解放

3. **鍵とデータの分離**:
   - マスター暗号化キーはKMS内部にのみ存在
   - Cloud Runサービスアカウントはencryptとdecryptのみ権限付与
   - データベース侵害時も平文キーは漏洩しない

### 4. データベース設計

**正規化**: 第3正規形（3NF）
**命名規則**: スネークケース、複数形テーブル名
**主キー**: UUID v4
**タイムスタンプ**: `created_at`、`updated_at`、`deleted_at`（ソフトデリート）

**主要テーブル**:
- `users`: email（UK）、name、image、openai_api_key_encrypted
- `chat_sessions`: user_id（FK）、coding_rule_id（FK、NULL可）、title、language
- `messages`: chat_session_id（FK）、role（user/assistant）、content、model_name、tokens_used
- `coding_rules`: user_id（FK）、rule_name、rule_content、is_active

**外部キー制約のCASCADE設定**:
- `chat_sessions.user_id` → CASCADE（ユーザー削除 = セッション削除）
- `chat_sessions.coding_rule_id` → SET NULL（ルール削除 = セッション保持）
- `messages.chat_session_id` → CASCADE（セッション削除 = メッセージ削除）
- `coding_rules.user_id` → CASCADE（ユーザー削除 = ルール削除）

### 5. ユーザー状態別機能

```
ゲスト（未認証）:
  ✅ TinySwallowのみ（UI非表示）
  ❌ GPT-4o（認証必須）
  ❌ 履歴保存・閲覧

ログイン + オンライン:
  ✅ モデル選択（TinySwallow / GPT-4o）
  ✅ 履歴管理（全機能）
  ✅ コーディングルール（DB接続時）

ログイン + オフライン:
  ✅ TinySwallowのみ
  ✅ キャッシュ済み履歴（読み取り専用）
  ❌ GPT-4o（API接続必要）
  ❌ 履歴新規保存（DB接続必要）
```

**モデル選択ロジック**:
```
IF ユーザー状態 == ゲスト:
    モデル = TinySwallow（固定、UI非表示）
ELSE IF ネットワーク状態 == オフライン:
    モデル = TinySwallow（GPT-4o無効化）
ELSE IF ログイン状態 AND APIキー未登録:
    モデル = TinySwallow（GPT-4oグレーアウト）
    画面上部に「GPT-4oを有効化」バナー表示＋登録ボタン
ELSE IF ログイン状態 AND APIキー登録済み:
    モデル = ユーザー選択（TinySwallow / GPT-4o選択可能）
```

## データベースマイグレーション

```bash
# 新規マイグレーション作成
alembic revision --autogenerate -m "説明"

# マイグレーション実行
alembic upgrade head

# 1つ前にロールバック
alembic downgrade -1
```

**重要**: 本番環境では必ずバックアップ取得後にマイグレーション実行

## コードレビュー観点

LLMは以下の観点でコードをレビュー:
1. **バグ・エラー検出**: 文法エラー、ロジックエラー、ランタイムエラー
2. **コード品質**: 可読性、命名規則、コメント
3. **ベストプラクティス**: 言語固有の推奨パターン、アンチパターン
4. **セキュリティ**: SQLインジェクション、XSS、機密情報のハードコーディング
5. **保守性**: コード複雑度、責務分離、リファクタリング提案

## 入力制約

**コード入力文字数制限**:
- デモ版: 1〜1,000文字
- 本番版: 1〜20,000文字

**言語サポート**: Monaco Editorによる自動判定

## セキュリティチェックリスト

- ✅ HTTPS強制（TLS）
- ✅ 入力サニタイズ（XSS防止）
- ✅ SQLインジェクション対策（ORMのパラメータ化クエリ）
- ✅ JWT HTTP-only Cookie（localStorageにトークン保存しない）
- ✅ APIキーのKMS暗号化（平文保存禁止）
- ✅ OpenAI APIのバックエンドプロキシ（フロントエンドから直接呼び出し禁止）
- ✅ Row Level Security（RLS）- 本番環境で実装予定
- ✅ ソフトデリートパターン（監査証跡）

## 機能フラグ（ユーザー状態）

ユーザー認証状態とネットワーク状態をチェックして以下を決定:
- モデル選択UIの表示/非表示
- GPT-4oの有効/無効
- 履歴保存・読み込み可否
- コーディングルール機能の可否

## 仕様書ドキュメント

**実装前に必読**:
- [README.md](README.md) - 概要、技術スタック、価値提案
- [docs/feature-spec.md](docs/feature-spec.md) - 機能要件、UIフロー
- [docs/database-spec.md](docs/database-spec.md) - スキーマ、ER図、制約
- [docs/security-spec.md](docs/security-spec.md) - 認証、暗号化、脅威モデル
- [docs/design-spec.md](docs/design-spec.md) - デザインシステム、カラーパレット、MUI実装ガイド
- [docs/infra-spec.md](docs/infra-spec.md) - GCP、Terraform、OpenAI API、運用コスト方針
- [docs/test-spec.md](docs/test-spec.md) - テスト戦略、Playwright、パフォーマンステスト
- [docs/development-guide.md](docs/development-guide.md) - セットアップ、開発フロー（未実装）

### ⚠️ 仕様書メンテナンスの重要原則

**README.md又は各種仕様書を修正する際には、常に以下を確認すること**:
- ファイル間の矛盾がないか（特にREADME ↔ 各種仕様書）
- 整合性の欠如がないか（技術スタック、文字数制限、モデル名など）
- 誤記や不備がないか（タイポ、古い情報、リンク切れ）
- 問題があれば即座に修正すること

**特に注意が必要な項目**:
- 文字数制限: 「1〜1,000文字（デモ版）/ 1〜20,000文字（本番版）」で統一
- モデル名: 「TinySwallow-1.5B」「GPT-4o」で統一（スペースやハイフンに注意）
- セッション戦略: JWT専用（データベースセッションなし）
- APIキー管理: Google Cloud KMS暗号化、バックエンドプロキシ
- 機能ID: README.mdと機能仕様書で統一（例: コーディングルール管理 = FR-014）

## 開発フロー方針

### 🔀 Git運用ルール

**重要**: このプロジェクトでは以下のGit運用ルールを厳格に守ること

1. **ブランチ運用とPRレビュー**:
   - リポジトリへの変更は**必ずブランチを切って実施**する
   - mainブランチへの直接コミットは禁止
   - **全てのPRはオーナーが手動で確認**してからマージする
   - 自動マージは使用しない

2. **Rebase優先**:
   - ブランチの更新には**常にgit rebaseを使用**する
   - `git merge`は使用しない
   - 理由: リニアな履歴を保ち、コミットグラフをクリーンに保つため

3. **基本的なワークフロー**:
   ```bash
   # ブランチ作成
   git checkout -b feature/your-feature

   # 作業中にmainが更新された場合
   git checkout main
   git pull
   git checkout feature/your-feature
   git rebase main

   # コンフリクト解決後
   git push -f origin feature/your-feature

   # PR作成後、オーナーのレビュー・承認待ち
   ```

4. **ブランチ命名規則**:
   - 仕様書更新: `docs/description`
   - 機能追加: `feature/description`
   - バグ修正: `fix/description`
   - インフラ変更: `infra/description`

5. **開発前の仕様書確認**:
   - **開発着手前に必ず全ての関連仕様書を熟読**すること
   - 開発タスクブランチでは**仕様書の変更は決して行わない**
   - 理由: 開発に引っ張られて意図せず仕様が変更され、期待する機能が実装されないことを防ぐため

6. **仕様書の不備発見時の対応**:
   - 開発中に仕様書の不備・追記・修正が必要なことが判明した場合、**必ずオーナーに通知**する
   - 開発を一時停止し、**別ブランチで仕様書のみを修正**する
   - 仕様書修正PRをマージ後、開発ブランチをrebaseして開発を再開する

### 🔒 仕様書とコードの分離原則

**重要**: コードの修正と仕様書の修正は**必ず別々のPR**として管理すること

#### 原則1: 仕様書の固定化
- 開発中は仕様書を固定化された状態に保つ
- 全ての実装は、常に同じ仕様書を参照して行う
- これにより、開発途中での方針変更や機能理解の誤りによるバグを防止

#### 原則2: 仕様書更新の優先順位
```
1. 仕様書に齟齬・矛盾を発見 → まず仕様書修正PRを作成・マージ
2. 仕様書がマージされた後 → 固定化された仕様書を元にコード実装PRを作成
```

#### 原則3: コミット前の整合性チェック
- コミット前に必ず各種仕様書間の整合性を確認
- 以下の項目を重点的にチェック:
  - README ↔ 機能仕様書 ↔ DB仕様書 ↔ セキュリティ仕様書
  - 機能ID、文字数制限、モデル名、技術スタック名の統一
  - データベーススキーマとER図の一致
  - APIキー管理方式の一貫性

#### 原則4: PRの種類による確認事項

**仕様書更新PRの場合**:
- [ ] 全仕様書間の整合性を確認済み
- [ ] 機能ID、文字数制限、モデル名などの表記が統一されている
- [ ] 誤記や不備がない
- [ ] マージ後に固定化された仕様書を元に開発を進められる

**コード実装PRの場合**:
- [ ] 各種仕様書との整合性を確認済み
- [ ] 仕様書に記載された要件を満たしている
- [ ] 仕様書との齟齬が発見された場合は、別PRで仕様書を先に修正済み

### 開発ワークフロー例

```
1. 機能追加の要望
   ↓
2. 仕様書を更新（README、機能仕様書など）
   ↓
3. 仕様書更新PRを作成・レビュー・マージ
   ↓
4. 固定化された仕様書を元に実装開始
   ↓
5. コード実装PRを作成・レビュー・マージ
   ↓
6. 実装中に仕様の齟齬を発見
   ↓
7. 実装を一時停止し、仕様書修正PRを作成
   ↓
8. 仕様書修正PRをマージ後、実装を再開
```

## 📝 タスク管理戦略

### タスク管理ファイル

タスク管理は`tasks/current.md`で箇条書き管理します。開発前にタスクを細かく分け、計画的に順序立てて開発を進めます。

### current.mdの構造

**ファイル形式**:
```
タスク名 ステータス メモ URL1 URL2 ...
```

**ステータス**:
- **GO待ち**: 開発着手のGOサイン待ち（決裁待ち、PdM経由で確認）
- **開発中**: GOサイン後に移行（実際は未着手でもGOが出たら開発中）
- **待ち**: 他の担当者の作業待ち（QA作業、レビュー、仕様確認、リリース担当者など）
- **完了**: 全作業完了、リリース後確認済み（原則ステータス・メモ不変）

**優先度**:
- タスクは優先度順に並ぶ
- 完了ステータスのタスクは末尾に移動

### タスク管理操作

依頼に基づき以下の操作を実施します（複数操作をまとめて依頼可能）：

1. **出力**:
   - `current.md`の現状を表示（完了ステータス以外）
   - フォーマット例:
     ```
     【1】タスク名 - ステータス
         メモ
         URL1
         URL2

     【2】タスク名 - ステータス
         メモ
         URL1
         URL2
     ```

2. **追加**:
   - `current.md`にタスクを追加
   - 完了以外のタスクの最後尾に追加
   - ステータス指定なければデフォルト「開発中」

3. **削除**:
   - 指定したタスクを削除

4. **ステータス更新**:
   - 指定したステータスに更新
   - 完了ステータスになったタスクは末尾に移動（優先度最低に変更）

5. **メモ更新**:
   - メモを更新
   - 更新後はタスク出力

### タスク管理の流れ

```
1. タスクを細かく分けて作成（優先度順）
   ↓
2. 各タスクに対して開発ブランチを切る
   ↓
3. 仕様書を熟読
   ↓
4. 開発実施
   ↓
5. PR作成・レビュー・マージ
   ↓
6. ステータスを「完了」に更新（末尾に移動）
   ↓
7. 次のタスクへ
```

---

## Serena MCPサーバー連携

このプロジェクトではSerena MCPサーバーを使用してコード解析とプロジェクト管理を行います。

**プロジェクト設定**: `.serena/config.json`にプロジェクト専用の設定が保存されています
- プロジェクトルート: `/Users/yuki-mac/claude-code/code-review-demo`
- コンテキスト: IDE Assistant
- 対応言語: TypeScript、Python
- 除外パターン: `node_modules/`, `.next/`, `dist/`, `build/`など

**Serena MCPの利点**:
- シンボル単位での効率的なコード読み取り（ファイル全体を読まずに必要な関数やクラスのみ取得）
- プロジェクト構造の俯瞰的把握
- 参照関係の追跡
- メモリ機能によるプロジェクト知識の蓄積

**注意**: `.serena/`ディレクトリは`.gitignore`で除外されており、プロジェクト固有の履歴や設定はGit管理されません

## 開発コマンド（実装時に追加予定）

### フロントエンド（Next.js）
```bash
# 開発サーバー起動
npm run dev

# ビルド
npm run build

# 本番サーバー起動
npm start

# Lint
npm run lint

# テスト
npm test
```

### バックエンド（FastAPI）
```bash
# 開発サーバー起動
uvicorn main:app --reload

# テスト
pytest

# マイグレーション作成
alembic revision --autogenerate -m "description"

# マイグレーション実行
alembic upgrade head
```

---

## 将来の拡張（MVP外）

- データベースセッション（JWTから移行）- 即座の無効化対応
- セッション共有機能 - チームコラボレーション
- プロンプトテンプレート
- チーム機能
- Read Replica、接続プール（PgBouncer）
- Point-in-Time Recovery（PITR）
- High Availability（HA）構成
- マテリアライズドビュー（分析用）
