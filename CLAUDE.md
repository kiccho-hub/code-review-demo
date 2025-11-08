# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

**デュアルLLM対応AIコードレビューアプリケーション**：オンデバイスTinySwallow-1.5B（WebAssembly）とクラウドベースOpenAI GPT-4oの両方をサポート。商談用MVPデモとして設計され、最大100ユーザー、月間約100リクエストを想定。

**リポジトリ**: https://github.com/kiccho-hub/code-review-demo

**現在の開発状態**: Phase 19準備中（Phase 0-18完了）
- ✅ 完了: Phase 0-18（環境セットアップ〜品質チェック）
- ⏳ 残り: Phase 19（MVP完成・統合確認）
- 📍 次: Phase 19（MVP完成・統合確認 - Issue #32）
- 📊 進捗率: 95% (20/21 Issues完了)

**主要な完了マイルストーン**:
- Phase 11: TinySwallow統合完了（WebLLM、IndexedDB未使用）
- Phase 11.5: GPT-4o統合完了（SSE、バックエンドプロキシ）
- Phase 12: データ永続化完了（DB保存のみ、LocalStorage未使用）
- Phase 13-14: オフライン対応・エラーハンドリング完了
- Phase 15-16: テスト実装・統合テスト完了
- Phase 17: ドキュメント整備完了（プロンプト定数化、検証分離）

### 📌 最近の重要な変更（Phase 17以降）

**Phase 17（PR #57, 2025-11-03）: バックエンド整理とセキュリティ強化**
- **プロンプト定数化**: AIプロンプトを`app/constants/prompts.py`に集約（メンテナンス性向上）
- **検証ロジック分離**:
  - コード入力検証: `core/input_validator.py`（プログラミング言語、文字数制限）
  - プロンプトインジェクション検出: `core/prompt_injection_detector.py`（セキュリティ特化）
  - 出力フィルタリング: `core/output_filter.py`（システムプロンプト漏洩検出）
- **テストカバレッジ向上**: 各検証モジュールに専用テストケース追加

**Phase 11.5（PR #50, 2025-10-28）: GPT-4o統合とデフォルトモデル変更**
- **GPT-4oストリーミング対応**: Server-Sent Events（SSE）による段階的応答表示
- **バックエンドプロキシパターン**: フロントエンドからOpenAI API直接呼び出しを禁止、セキュリティ強化
- **デフォルトモデル変更**: TinySwallow → GPT-4o（最新知識・高精度レビュー優先）
- **ユーザー状態別制御**: ゲスト時はTinySwallow固定、ログイン時は選択可能

**Phase 13（PR #52, 2025-10-30）: オフライン対応**
- **ネットワーク状態検知**: `useOnlineStatus` hookによるリアルタイム監視
- **自動モデル切替**: GPT-4o選択中にオフライン検出 → TinySwallowに自動切替 + Toast通知
- **条件付きDB保存**: オンライン時のみDB保存、オフライン時はメモリ保持（ページリロードで消える）

## アーキテクチャ

### フロントエンド（Next.js 15）
- **フレームワーク**: Next.js 15（App Router、Server Components）
- **React**: React 19
- **UIライブラリ**: Material-UI v7 + Emotion
- **コードエディタ**: Monaco Editor（VS Code同等）
- **認証**: NextAuth.js（Google OAuth 2.0 + JWTセッション戦略）
- **LLM統合**:
  - TinySwallow-1.5BはWebAssembly経由でブラウザ内実行
  - GPT-4oはバックエンドプロキシ経由でアクセス（フロントエンドから直接呼び出さない）

### ページ構成とモックアップ

**⭐ 重要**: 実装時は`mockups/`ディレクトリのHTMLモックアップと`mockups/README.md`を参照してください。

### ページルートとモックアップのマッピング

| アプリルート | モックアップファイル | 説明 | 認証要否 |
|-------------|-------------------|------|---------|
| `/` | `mockups/index.html` | ランディングページ（ホーム） | 不要 |
| `/new` | `mockups/new-page.html` | 新規コードレビューページ（メイン） | 任意 |
| `/history` | `mockups/history-list.html` | レビュー履歴一覧ページ | 必須 |
| `/history/[id]` | `mockups/new-page.html` ⚠️ | 過去のレビュー詳細ページ | 必須 |
| `/login` | `mockups/login.html` | ログインページ（Google OAuth） | 不要 |
| `/settings` | `mockups/settings.html` | 設定ページ（プロフィール、APIキー） | 必須 |

**⚠️ 重要**: `/new`と`/history/[id]`は同じUI（`new-page.html`）を使用します。履歴データがあるかないかの違いのみです。

### デザインシステム（design-tokens.css）

全モックアップで使用されるデザイントークンが`mockups/assets/css/design-tokens.css`に定義されています：

- **カラーシステム**: Primary（#3B82F6）、Secondary（#8B5CF6）
- **タイポグラフィ**: Type Scale 1.250（12px〜36px）
- **スペーシング**: 8pxベース（4px〜80px）
- **シャドウ**: 青色ベースのソフトシャドウ
- **レイアウト定数**: ヘッダー高さ（64px）、サイドバー幅（280px）等

詳細は`mockups/README.md`の「デザインシステム概要」セクションを参照してください。

### 共通UIコンポーネント

実装時に再利用可能なコンポーネントとして切り出すべき7つのパターン：

1. **Header** - ロゴ、ナビゲーション、ユーザーメニュー
2. **Sidebar** - 開閉トグル（矩形＋シェブロンアイコン）、履歴10件、プロフィール
3. **ModelSelector** - TinySwallow/GPT-4o選択、状態制御
4. **CustomSelect** - Material-UI風ドロップダウン、チェックマーク付き
5. **CodeEditor** - Monaco Editor統合、文字数カウント
6. **ReviewResult** - Sparkles SVGアバター、Markdown表示、コードブロックコピー機能
7. **Banner** - info/warning/error の3種類

実装コード例は`mockups/README.md`の「共通UIコンポーネント」セクションを参照してください。

### サイドバー（Claude.aiスタイル）
- 開閉可能な左サイドバー
  - 履歴の上位10件を表示
  - プロフィールページへのリンク
  - ログイン状態でのみ表示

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
- ブラウザ上で動作（WebAssembly via WebLLM）
- オフライン対応、APIコストゼロ
- WebLLMによるモデルキャッシュ（ブラウザ標準機能）
- ストリーミング生成対応
- 用途: 機密コード、オフライン環境、頻繁なレビュー

**⚠️ MVP版での実装**:
- IndexedDBは使用しない（WebLLMの内部キャッシュのみ）
- オフライン時のデータ保存なし（メモリのみ、ページリロードで消える）
- LocalStorageによるオフライン同期は将来の拡張機能（Phase 20以降）

**GPT-4o（クラウド）**:
- ユーザー自身のAPIキー経由でアクセス
- バックエンドプロキシパターン（フロントエンドから直接呼び出さない）
- 最新知識、高度な推論能力
- 用途: 最新技術、複雑な分析、重要な判断

**TinySwallow統合の技術詳細**:
- **サービス**: `frontend/lib/services/tinyswallow.ts`
- **Hook**: `frontend/hooks/useChatGeneration.ts`（生成ロジック分離）
- **UI**: `TinySwallowDownloader.tsx`（ダウンロード進捗表示）
- **クリーンアップ**: ページ遷移時にエンジンリセット、メモリ解放

### 2. 認証とセッション管理

**戦略**: JWT専用（データベースセッションなし）
- JWTをHTTP-only Cookieに保存（アクセストークン1時間、リフレッシュトークン7日）
- Google OAuthは認証のみ（Google APIの利用なし）
- OAuthトークンはデータベースに保存しない
- ユーザー基本情報（email、name、image）のみ永続化
- **MVP版スコープ**: アクセストークンの保持のためにデータベースは利用しない（JWTのみ）

**理由**: サーバーレス環境に最適、スケーラブル、セキュリティリスク低減

### 3. APIキーセキュリティ（最重要）

**カラム名**: `users.openai_api_key_encrypted`（全環境共通）
**暗号化方針**: 環境によって異なる

| 環境 | 暗号化方式 | 保存形式 | 理由 |
|-----|----------|---------|------|
| **ローカル（MVP）** | なし | 平文 | 開発効率優先、GCPアカウント不要 |
| **デプロイ（本番）** | Google Cloud KMS | 暗号文（Base64） | セキュリティ・ベストプラクティス準拠 |

**本番版フロー**:
1. **登録**: フロントエンド→HTTPS→バックエンド→KMS暗号化→DB保存（Base64）
2. **使用**: 認証トークン送信→DB取得→KMS復号化→メモリ展開→OpenAI API呼び出し→メモリ解放
3. **セキュリティ**: マスター鍵はKMS内のみ、サービスアカウントは暗号化/復号化のみ権限、DB侵害時も平文漏洩なし

### 4. データベース設計

**正規化**: 第3正規形（3NF）
**命名規則**: スネークケース、複数形テーブル名
**主キー**: UUID v4
**タイムスタンプ**: `created_at`、`updated_at`、`deleted_at`（ソフトデリート）

**主要テーブル**:
- `users`: email（UK）、name、image、openai_api_key_encrypted（ローカル: 平文、本番: KMS暗号化）
- `chat_sessions`: user_id（FK）、title、language
  - **生成タイミング**: `/new`ページでユーザーが入力し、アプリがレスポンスを返した時に自動生成
- `messages`: chat_session_id（FK）、role（user/assistant）、content、model_name、tokens_used

**外部キー制約のCASCADE設定**:
- `chat_sessions.user_id` → CASCADE（ユーザー削除 = セッション削除）
- `messages.chat_session_id` → CASCADE（セッション削除 = メッセージ削除）

### 5. ユーザー状態別機能

**ゲスト**: TinySwallowのみ、履歴なし
**ログイン+オンライン**: モデル選択可、履歴管理、SSEストリーミング
**ログイン+オフライン**: TinySwallowのみ、キャッシュ済み履歴（読み取り専用）

**モデル選択**: ゲスト→TinySwallow固定、オフライン→TinySwallow固定、APIキー未登録→バナー表示、APIキー登録済み→選択可能

### 6. 処理フローアーキテクチャ

**6つの処理パターン**（ユーザー状態 × ネットワーク状態 × モデル選択）:
| # | ユーザー | ネットワーク | モデル | DB保存 | ローカル保存 | MVP版実装 |
|---|----------|------------|--------|--------|------------|---------|
| 1 | ゲスト | オンライン | TinySwallow | ❌ | ❌ | ✅ データ保存なし |
| 2 | ゲスト | オフライン | TinySwallow | ❌ | ❌ | ✅ データ保存なし |
| 3 | ログイン | オンライン | TinySwallow | ✅ 非同期 | ❌ | ✅ DB保存のみ |
| 4 | ログイン | オンライン | GPT-4o | ✅ 同期 | ❌ | ✅ DB保存のみ |
| 5 | ログイン | オフライン | TinySwallow | ❌ | ❌ | ❌ 未実装 |
| 6 | ログイン | オフライン | GPT-4o | ❌ | ❌ | ❌ 未実装 |

**データ保存戦略（MVP版）**:

**ストレージ利用状況（MVP版）**:
| ストレージ種別 | 用途 | MVP版実装 | 備考 |
|------------|------|---------|------|
| **PostgreSQL** | セッション・メッセージ永続化 | ✅ 実装済み | ログインユーザー（オンライン）のみ |
| **SessionStorage** | 一時データ保持 | ❌ 未使用 | 将来の拡張候補（Phase 20+） |
| **LocalStorage** | オフライン一時保存 | ❌ 未使用 | 将来の拡張候補（Phase 20+） |
| **IndexedDB** | 構造化データ保存 | ❌ 未使用 | WebLLMの内部キャッシュのみ利用 |
| **メモリ** | Reactコンポーネント状態 | ✅ 実装済み | ゲスト・オフライン時のレビュー結果保持 |

**ユーザー種別ごとのデータ保存**:
- **ゲストユーザー**: データ保存なし（ページリロードで消えてOK、プライバシー重視）
- **ログインユーザー（オンライン）**: DB保存のみ（サーバー永続化、複数デバイス同期）
- **ログインユーザー（オフライン）**: データ保存なし（メモリのみ、ページリロードで消える）
- **将来の拡張（⏸️ MVP外）**: オフライン時LocalStorage一時保存 → オンライン復帰時DB同期（Phase 20以降で実装予定）

### 7. プロンプトインジェクション対策

**多層防御**（MVP版: L1+L3実装、L2は将来実装）:
- **L1**: プロンプト堅牢化（デリミタ、システム指示最上位）
- **L2**: 入力検証（Phase 2で実装予定、11カテゴリパターン検出）
- **L3**: アーキテクチャ制御（文字数制限、ホワイトリスト、最小権限、出力フィルタ）

## データベースマイグレーション

**主要コマンド**: `alembic current`（状態確認）、`alembic revision --autogenerate -m "説明"`（作成）、`alembic upgrade head`（実行）、`alembic downgrade -1`（ロールバック）

**重要**: 本番環境では必ずバックアップ取得後に実行。`autogenerate`は完璧ではないため手動確認必須。

## コードレビュー観点

LLMは以下の観点でコードをレビュー:
1. **バグ・エラー検出**: 文法エラー、ロジックエラー、ランタイムエラー
2. **コード品質**: 可読性、命名規則、コメント
3. **ベストプラクティス**: 言語固有の推奨パターン、アンチパターン
4. **セキュリティ**: SQLインジェクション、XSS、機密情報のハードコーディング
5. **保守性**: コード複雑度、責務分離、リファクタリング提案

## 重要な実装パターン

**📖 詳細なコード例は[implementation-guide.md](docs/implementation-guide.md)を参照**:
- ストリーミング生成とクリーンアップ（`useChatGeneration.ts`、`CodeReviewClient.tsx`）
- Server/Client Component分離（`app/new/page.tsx`、`NewPageClient.tsx`）
- 履歴ページでの初期状態復元（`app/history/[id]/page.tsx`、モデル選択復元ロジック）
- Chat_Sessions.modelカラムからの初期モデル復元パターン

### ストリーミングレスポンスパース（StreamParser）

**アーキテクチャ**: AIのストリーミングレスポンスを段階的にパースし、レビュー本文とコードを分離する。

**主要機能**:
- **リアルタイム表示**: `CONTENT_START` から `CODE_START` までをストリーミング中に表示
- **完了後パース**: `CODE_END` 検出後、位置ベースで完全パース
- **柔軟なマーカー検出**: `#{1,4}\s*MARKER\s*#{1,4}` パターンで多様な出力形式に対応
- **コードブロック自動除去**: ` ```javascript ... ``` ` から純粋なコードのみ抽出

**実装場所**: `frontend/lib/services/streamParser.ts`

**📖 詳細な実装パターン、プロンプトエンジニアリング戦略、トラブルシューティングは以下を参照**:
- [implementation-guide.md](docs/implementation-guide.md) - StreamParserセクション
- 位置ベースパース、マーカー検出ロジック、コードブロック除去の実装例
- レビューモード/チャットモードのプロンプト設計
- WebLLM API制約と回避方法
- デバッグ方法とよくあるエラー対処法

**重要なポイント**:
- マーカー検出は柔軟な正規表現 `#{1,4}\s*MARKER\s*#{1,4}` で実装
- 位置ベースパースで確実な抽出を実現（正規表現キャプチャグループより安全）
- コードブロック記号（` ``` `）は自動除去
- レビューモードは固定フォーマット、チャットモードはガイドライン方式
- WebLLM APIの制約: 最後のメッセージは必ず `user` または `tool` ロール（`assistant` ロールNG）

## 入力制限

**コード入力文字数制限**:
- 全ユーザー: 1〜20,000文字

**プロンプト総量制限**（システムプロンプト + 会話履歴 + 新規入力）:
- ゲストユーザー: 20,000文字
- ログインユーザー: 50,000文字

**言語サポート**: Monaco Editorによる自動判定（6言語対応）

## ルート管理

**重要**: 全てのページ遷移は`lib/constants.ts`の`ROUTES`定数を使用すること（ハードコーディング禁止）。

**主要ルート**: HOME(`/`), NEW(`/new`), LOGIN(`/login`), HISTORY(`/history`), HISTORY_DETAIL(id), SETTINGS(`/settings`)

**リダイレクトパターン**: ログアウト時→`/new`、未認証→`/login`、ログイン成功→`/new`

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
- SSEストリーミング表示の有効/無効

## 仕様書ドキュメント

**📖 実装前に必読**: README.md、`docs/`内の各種仕様書（feature, processing-flow, database, security, design, infra, test, implementation-guide）

## 📚 実装ガイド参照システム

**📖 詳細なコード例・設定は[implementation-guide.md](docs/implementation-guide.md)を参照**

**主要セクション**:
- **フロントエンド**: ページ構成、コンポーネント実装、エラーハンドリング、XSS/CSRF対策、Monaco Editor、NextAuth認証
- **バックエンド**: FastAPI基本、APIルーター、サービス層、JWT認証、KMS暗号化、レート制限、バリデーション
- **コード品質**: Biome設定、Ruff設定、VSCode設定
- **インフラ**: Docker構成、Terraform設定、CI/CD

### ⚠️ 仕様書メンテナンスの重要原則

**README.md又は各種仕様書を修正する際には、常に以下を確認すること**:
- ファイル間の矛盾がないか（特にREADME ↔ 各種仕様書）
- 整合性の欠如がないか（技術スタック、文字数制限、モデル名など）
- 誤記や不備がないか（タイポ、古い情報、リンク切れ）
- 問題があれば即座に修正すること

**特に注意が必要な項目**:
- 文字数制限: 「1〜20,000文字（全ユーザー共通）」で統一
- モデル名: 「TinySwallow-1.5B」「GPT-4o」で統一（スペースやハイフンに注意）
- セッション戦略: JWT専用（データベースセッションなし）
- APIキー管理: Google Cloud KMS暗号化、バックエンドプロキシ
- 機能ID: README.mdと機能仕様書で統一

## 🎨 コードスタイル・フォーマット要件

### TypeScript/JavaScript（フロントエンド）
- **フォーマッター**: Biome、**関数**: アロー関数、**インデント**: 2スペース、**クォート**: シングル、**セミコロン**: あり
- **コンポーネント配置**: 1) import → 2) アイコン → 3) メインコンポーネント → 4) styled components
- **保存時自動フォーマット**: 必須

### Python（バックエンド）
- **フォーマッター**: Ruff、**行長**: 88文字、**クォート**: ダブル、**インデント**: 4スペース
- **保存時自動フォーマット**: 必須

### VSCode設定
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "biomejs.biome",
  "[python]": { "editor.defaultFormatter": "charliermarsh.ruff" }
}
```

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

### タスク管理ファイル: TASKS.md

プロジェクトルートの`TASKS.md`でMVP開発タスクを管理します（130タスク、21フェーズ構成）。

**ファイル場所**: `/Users/yuki-mac/claude-code/code-review-demo/TASKS.md`

**構造**:
- Phase 0-19: ローカルMVP開発（112タスク）
- Phase 20-21: GCP手動移行 → Terraform化（18タスク、⏸️保留）

**ステータス**:
- 🔵 **未着手**: まだ開始していない
- 🟡 **進行中**: 現在作業中
- 🟢 **完了**: 実装・テスト完了
- ⏸️ **保留**: 後回し（GCP移行時など）

### 開発フロー

```
1. TASKS.mdから次のタスクを確認
   ↓
2. 関連仕様書を熟読（feature-spec.md, security-spec.md等）
   ↓
3. 必要に応じてフィーチャーブランチを作成
   ↓
4. 実装 + Biome/Ruffフォーマット適用
   ↓
5. ローカルテスト実行
   ↓
6. PR作成・レビュー・マージ
   ↓
7. TASKS.mdのステータスを🟢完了に更新
   ↓
8. 次のタスクへ
```

### 重要な開発方針

**ローカルMVP優先（Phase 0-19）**:
- GCPアカウント不要でフル機能動作
- APIキー暗号化は一時的にスキップ（平文DB保存）
- docker-compose でPostgreSQL起動
- 完全ローカル開発環境

**GCP移行は段階的（Phase 20-21）**:
- ローカルMVP完成後に着手
- Phase 20: 手動セットアップで学習
- Phase 21: Terraform化で自動化

---

## 📁 プロジェクト構造

**主要ディレクトリ**:
- `frontend/` - Next.js 15 (App Router, React 19, MUI v7, Biome)
  - `app/` - Pages（login, new, history, settings）
  - `components/features/` - ページ単位コンポーネント（new, review, history, settings, shared）
  - `e2e/` - Playwright E2Eテスト
- `backend/` - FastAPI (SQLAlchemy, Alembic, pytest, Ruff)
  - `app/api/v1/` - APIルーター
  - `app/core/` - セキュリティ、設定
  - `app/models/` - DB モデル
- `mockups/` - HTMLモックアップ（design-tokens.css、各ページHTML）
- `docs/` - 仕様書（feature, database, security, design, implementation-guide）

### フロントエンド components/features/ アーキテクチャ（重要）

**⭐ 設計原則**: ページ単位でコンポーネントを整理（機能単位ではない）

**ディレクトリ構成**: `new/`（/newページ専用）、`review/`（CodeReviewClient共有）、`history/`（/historyページ専用）、`settings/`（/settingsページ専用）、`shared/`（複数ページ共有）

**重要パターン**:
- `CodeReviewClient`: `/new`（空）と`/history/[id]`（過去メッセージ）の両方で使用
- インポート: `import { CodeInput } from '@/components/features/new'`（ページベース構造）
- Server/Client分離: Server Componentでデータ取得 → Client Componentに渡す

## Serena MCPサーバー連携

**設定**: `.serena/config.json`（IDE Assistant、TypeScript/Python対応、`.gitignore`で除外）
**利点**: シンボル単位の効率的コード読み取り、参照追跡、メモリ機能

## 📋 GitHub Issues連携とワークフローコマンド

**主要コマンド**:
- `/merge` - PRマージ後のローカル同期（main切替、pull、ブランチ削除）
- `/sync` - GitHub Issues ↔ TASKS.md同期（task-manager起動、進捗率計算）
- `/pr` - Pull Request作成支援（変更分析、タイトル生成）

**GitHub CLI**: `gh issue list/view/close`, `gh pr list/view/create`

詳細は [TASKS.md](TASKS.md) を参照。

---

## 開発コマンド

### クイックスタート（3ターミナル）
```bash
# Terminal 1: docker-compose up -d
# Terminal 2: cd backend && uvicorn app.main:app --reload
# Terminal 3: cd frontend && npm run dev
```

### よく使うコマンド
```bash
# フォーマット: npm run format (frontend), ruff format . (backend)
# テスト: npm run test:e2e:smoke, pytest --cov=app
# 型チェック: npx tsc --noEmit
# マイグレーション: alembic upgrade head
```

### トラブルシューティング
- PostgreSQL接続: `docker-compose ps`, `docker-compose logs -f postgres`
- ポート競合: `lsof -i :3000/:8000/:5432`, `kill -9 <PID>`

---

## 🚀 本番環境ビルド・デプロイ

**📖 詳細は[docs/gcp-deployment-guide.md](docs/gcp-deployment-guide.md)（1600行超の完全ガイド）を参照**

### クイックリファレンス

**デプロイコマンド**:
```bash
# 自動デプロイスクリプト使用（推奨）
cd frontend && ./scripts/deploy_frontend.sh
cd backend && ./scripts/deploy_backend.sh
```

**重要事項**:
- **Dockerビルド**: ARM Mac（M1/M2/M3）では`--platform linux/amd64`必須
- **service.yaml**: フロント・バックエンド共に`service.yaml`でデプロイ
- **マイグレーション**: コールドスタート最適化のためデプロイ前に手動実行（`./scripts/run_migration.sh`）
- **Secret Manager**: 機密情報（DB_PASSWORD、NEXTAUTH_SECRET、OAuth認証情報）を管理

**主なトラブルシューティング**:
- アーキテクチャミスマッチ: `docker build --platform linux/amd64`
- Cloud SQL接続: サービスアカウントに`roles/cloudsql.client`権限付与
- OAuth認証エラー: リダイレクトURI登録確認
- CORS エラー: バックエンドの`CORS_ORIGINS`環境変数設定

**参考ドキュメント**:
- `frontend/service.yaml`, `backend/service.yaml` - Cloud Run設定
- `frontend/Dockerfile`, `backend/Dockerfile` - コンテナ定義
- `backend/scripts/deploy_backend.sh` - デプロイスクリプト

---

## 🚀 MVP開発の段階的アプローチ

### ローカルMVP優先戦略

このプロジェクトは**ローカル開発 → GCP手動移行 → Terraform化**の3段階で進めます。

**Phase 0-19（ローカルMVP）**:
- GCPアカウント不要
- docker-compose で PostgreSQL
- APIキーは一時的に平文保存
- 完全ローカル環境で全機能動作
- 目標: フル機能のMVPデモ完成

**Phase 20（GCP手動セットアップ）**:
- GCPアカウント作成・学習
- Cloud SQL, KMS, Secret Manager を手動設定
- APIキー暗号化への移行
- 本番環境の理解を深める

**Phase 21（Terraform化）**:
- 手動設定をコード化
- IaCによる再現性確保
- 自動デプロイパイプライン

### 現在の最優先タスク

**Phase 19: MVP完成・統合確認（Issue #32）** - 最終フェーズ

**残りタスク**:
- 最終統合テスト（E2E、セキュリティ、パフォーマンス）
- ドキュメント最終レビュー（README、各種仕様書）
- デプロイ準備（環境変数、Dockerイメージ）
- MVP完成宣言

**最近の完了フェーズ**:
- ✅ **Phase 17（PR #57）**: バックエンド整理とセキュリティ強化
  - プロンプト定数化（`app/constants/prompts.py`）
  - 検証ロジック分離（input_validator、prompt_injection_detector、output_filter）
- ✅ **Phase 15-16**: テスト実装・統合テスト完了
- ✅ **Phase 13-14**: オフライン対応・エラーハンドリング完了
  - オフライン自動モデル切替（GPT-4o → TinySwallow + Toast通知）
- ✅ **Phase 12**: データ永続化完了（DB保存のみ、LocalStorage未使用）
- ✅ **Phase 11.5**: GPT-4o統合完了（SSE、バックエンドプロキシ）
- ✅ **Phase 11**: TinySwallow統合完了（WebLLM、IndexedDB未使用）
- ✅ **Phase 10**: 言語自動判定、レビュースタイル選択、モバイルUX最適化
- ✅ **Phase 9**: Theme Typography統合、モデル選択、ルート管理一元化

**⚠️ 実装時の注意**:
- `mockups/`ディレクトリのHTMLモックアップを厳密に参照
- 全てのProviderは`app/providers.tsx`に集約済み
- Biomeフォーマット適用（アロー関数、シングルクォート、セミコロンあり）
- Styled Componentsは説明的なネーミング、sxは単一プロパティのみ
- ページ遷移は必ず`ROUTES`定数を使用

詳細は [GitHub Issue #32](https://github.com/kiccho-hub/code-review-demo/issues/32) を参照してください。

---

## 🤖 開発用サブエージェント構成

このプロジェクトでは、開発効率と品質を最大化するために**3つの専門サブエージェント**を使用します。

### 1. implementation-agent（実装エージェント）⭐ 最優先

**役割**: フロントエンド・バックエンド・インフラの一括実装 + 品質保証サイクル

**担当範囲**:
- Next.js実装（pages, components, hooks）
- FastAPI実装（routers, services, models）
- Terraform（GCP設定）
- データベースマイグレーション
- 認証・セキュリティ実装

**コード品質要件**:
- **必須**: 生成されるコードは常にリンター/フォーマッターによって可読性の高い一貫性のあるフォーマットであること
- **コメント**: すべてのコメントは日本語で記載すること
- **TypeScript/JavaScript**: Biomeによる自動フォーマット（インデント2、シングルクォート、セミコロンあり、アロー関数使用）
- **Python**: Ruffによる自動フォーマット（行長88、ダブルクォート、インデント4）
- **保存時自動フォーマット**: 必須

**フロントエンド実装の追加要件**:
- **Styled Componentsネーミング**: 明確なネーミング（例: `HeaderBox`, `KeyIcon`）、機能上の特記事項のみコメント
- **Provider集約**: 全Provider を`app/providers.tsx`に集約
- **Mockup準拠検証**: `mockups/`ディレクトリのHTMLと完全一致確認（レスポンシブ含む）
- **実装ルール遵守**: 完了後にエージェント指示・実装ガイドと照合、違反即修正

**実装時の必須チェック**:
- ✅ 実装完了後、必ず`npx tsc --noEmit`でTypeScriptエラーをチェック
- ✅ ファイル内のTypeScriptエラーが存在する場合は即座に解消
- ✅ 未使用のインポート・変数・関数を削除
- ✅ Biome/Ruffフォーマット適用

**実装完了後の自動品質保証サイクル**:

1. **実装フェーズ**:
   - コードを実装
   - リンター/フォーマッター適用（Biome/Ruff）
   - 日本語コメント付与

2. **仕様整合性検証（自動実行）**:
   - spec-compliance-validatorを起動
   - 実装と仕様書の整合性を確認
   - 不整合があれば即座に修正

3. **テスト検証（自動実行）**:
   - test-guardianを起動
   - テストコード生成・実行
   - テスト失敗時の対応:
     - **テストコードに問題**: test-guardianにテスト修正を依頼
     - **実装コードに問題**: implementation-agentでコード修正 → 再度ステップ2から実行

4. **完了報告**:
   - 実装内容の日本語解説
   - 手動で動作確認するための具体的手順
   - 使用したライブラリ・技術の説明（初心者向け）

**実行方法**: `/implement feature/name` → 一括実装 → 自動品質保証サイクル → 解説・動作確認手順提示

---

### 2. spec-guardian（仕様整合性守護エージェント）⭐ 重要

**役割**: 実装と仕様書の整合性検証＋セキュリティ監査

**チェック項目**:
- 実装と仕様書の整合性検証
- セキュリティ要件の実装確認（XSS、CSRF、プロンプトインジェクション対策）
- 仕様書間の矛盾検出
- 命名規則・コーディングスタイル確認
- データベーススキーマと実装の一致
- APIエンドポイントと仕様の整合性

**検証対象の仕様書**:
- ✅ feature-spec.md（機能要件）
- ✅ database-spec.md（DB仕様）
- ✅ security-spec.md（セキュリティ要件）
- ✅ processing-flow-spec.md（処理フロー）
- ✅ design-spec.md（デザイン）
- ✅ implementation-guide.md（実装ガイド）

**実行タイミング**: implementation-agent完了直後（自動）、PR作成前、仕様書更新後

---

### 3. test-automation（テスト自動化エージェント）⭐ 必須

**役割**: テストコード生成＋全テスト実行＋結果分析

**担当範囲**:

**テストコード生成**:
- Vitest（フロントエンド単体テスト）
- Playwright（E2Eテスト、@smokeタグ）
- pytest（バックエンド単体テスト・統合テスト）
- セキュリティテスト（プロンプトインジェクション全パターン）

**テストコード品質要件**:
- **必須**: 全テストケースに日本語コメントで目的・内容を記載
- **Python**: docstring（`"""テストの説明"""`）、**TypeScript**: `// テストの説明`
- **カバレッジ**: 80%以上目標

**テスト実行**: `npm run test:e2e:smoke`, `pytest --cov=app --cov-report=html`

**結果分析**:
- カバレッジレポート（目標80%以上）
- 失敗テストの詳細分析
- 修正提案の生成

**実行タイミング**:
- implementation-agent完了直後（自動）
- spec-guardian検証後（自動）
- PR作成前

---

### エージェント連携フロー（自動品質保証サイクル）

```
1. 仕様書確認（必須）
   ↓
2. implementation-agent起動
   → フロント+バック+インフラを一括実装
   → リンター/フォーマッター適用（Biome/Ruff）
   → 日本語コメント付与
   ↓
3. spec-compliance-validator起動（自動）
   → 仕様整合性チェック
   → セキュリティ監査
   → 不整合検出時:
     - implementation-agentでコード修正
     - ステップ3を再実行
   ↓
4. test-guardian起動（自動）
   → テストコード生成
   → 全テスト実行（単体・統合・E2E・セキュリティ）
   → カバレッジ80%確認
   → テスト失敗時:
     【テストコードに問題】
       - test-guardianでテスト修正
       - ステップ4を再実行
     【実装コードに問題】
       - implementation-agentでコード修正
       - ステップ3（仕様チェック）から再実行
   ↓
5. 完了報告
   → 実装内容の日本語解説
   → 手動動作確認手順の提示
   → 使用技術・ライブラリの初心者向け説明
   ↓
6. 全サイクル完了 → PR作成可能
   → オーナーレビュー → マージ
```

**重要**: このサイクルは実装エージェント起動時に**自動的に実行**されます。手動での各エージェント起動は不要です。

**注**: パフォーマンステストはMVP版では実装しません。本番環境構築後、ユーザー増加に応じて段階的に導入します。

---

## 将来の拡張（MVP外）

- 差分比較機能（Monaco Diff Viewer）
- Phase 20-21: GCP移行 + Terraform化
- データベースセッション、セッション共有、プロンプトテンプレート、チーム機能
- Read Replica、PgBouncer、PITR、HA構成、マテリアライズドビュー
- パフォーマンステスト、プロンプトインジェクション L2防御
