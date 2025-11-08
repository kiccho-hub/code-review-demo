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
- `users`: email（UK）、name、image、openai_api_key_encrypted（ローカル: 平文、本番: KMS暗号化）
- `chat_sessions`: user_id（FK）、title、language
  - **生成タイミング**: `/new`ページでユーザーが入力し、アプリがレスポンスを返した時に自動生成
- `messages`: chat_session_id（FK）、role（user/assistant）、content、model_name、tokens_used

**外部キー制約のCASCADE設定**:
- `chat_sessions.user_id` → CASCADE（ユーザー削除 = セッション削除）
- `messages.chat_session_id` → CASCADE（セッション削除 = メッセージ削除）

### 5. ユーザー状態別機能

```
ゲスト（未認証）:
  ✅ TinySwallowのみ（UI非表示）
  ❌ GPT-4o（認証必須）
  ❌ 履歴保存・閲覧
  ⏸️ 差分比較機能（将来の開発項目）

ログイン + オンライン:
  ✅ モデル選択（TinySwallow / GPT-4o）
  ✅ 履歴管理（全機能）
  ✅ SSEストリーミング表示
  ⏸️ 差分比較機能（将来の開発項目）

ログイン + オフライン:
  ✅ TinySwallowのみ
  ✅ キャッシュ済み履歴（読み取り専用）
  ❌ GPT-4o（API接続必要）
  ❌ 履歴新規保存（DB接続必要）
  ⏸️ 差分比較機能（将来の開発項目）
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

**多層防御アプローチ**（MVP版ではL1、L3を実装。L2は将来実装予定）:

**L1: プロンプト堅牢化**（MVP版で実装）
- デリミタ使用（`###`、`"""`）で命令とデータを分離
- システム指示を最上位に配置、絶対的ルールの明記

**L2: 入力検証**（Phase 2で実装予定）
- 11カテゴリの攻撃パターン検出とブロック
- 重大度（CRITICAL / HIGH / MEDIUM）に応じた処理
- フロントエンドとバックエンドでの二重検証
- 詳細は[セキュリティ仕様書 Phase 2](docs/security-spec.md)を参照

**L3: アーキテクチャレベルの制御**（MVP版で実装）
- 基本的な入力検証（文字数制限、プログラミング言語ホワイトリスト）
- 最小権限の原則（コード実行、外部API呼び出し、DB/ファイルアクセスすべて禁止）
- 出力フィルタリング（システムプロンプト漏洩検出、機密情報マスク）

**MVP版でのスコープ判断**:
- L1+L3の組み合わせで、MVP規模に必要十分なセキュリティレベルを確保
- L2は実装コストと誤検知リスクを考慮し、Phase 2（本番環境）で実装
- 実際の攻撃パターンを観測してから、より効果的なL2防御を設計

## データベースマイグレーション

```bash
# 現在のマイグレーション状態確認
alembic current

# 新規マイグレーション作成
alembic revision --autogenerate -m "説明"

# マイグレーション実行
alembic upgrade head

# 1つ前にロールバック
alembic downgrade -1

# マイグレーション履歴確認
alembic history

# 特定バージョンにダウングレード
alembic downgrade <revision_id>
```

**重要**:
- 本番環境では必ずバックアップ取得後にマイグレーション実行
- マイグレーションファイル作成後、必ず内容を確認してから適用
- `autogenerate`は完璧ではないため、手動で修正が必要な場合あり

## コードレビュー観点

LLMは以下の観点でコードをレビュー:
1. **バグ・エラー検出**: 文法エラー、ロジックエラー、ランタイムエラー
2. **コード品質**: 可読性、命名規則、コメント
3. **ベストプラクティス**: 言語固有の推奨パターン、アンチパターン
4. **セキュリティ**: SQLインジェクション、XSS、機密情報のハードコーディング
5. **保守性**: コード複雑度、責務分離、リファクタリング提案

## 重要な実装パターン

### ストリーミング生成とクリーンアップ
```typescript
// useChatGeneration.ts - ページ遷移時のクリーンアップパターン
const cleanup = useCallback(() => {
  const service = getTinySwallowService();
  if (isGenerating) service.stopGeneration();
  service.resetEngine(); // エンジンリセットでメモリ解放
}, [isGenerating]);

// CodeReviewClient.tsx - useEffectでの自動クリーンアップ
useEffect(() => {
  return () => {
    cleanup();
    setStreamingContent('');
  };
}, [cleanup]);
```

### Server/Client Component分離
```typescript
// app/new/page.tsx (Server Component) - データ取得
export default async function NewPage() {
  const session = await getServerSession(authOptions);
  const user = await getUser(session.user.id);
  return <NewPageClient session={session} hasApiKey={!!user.openai_api_key_encrypted} />;
}
```

### 履歴ページでの初期状態復元パターン
```typescript
// app/history/[id]/page.tsx (Server Component)
// セッション情報からモデルを復元し、CodeReviewClientに渡す
const reviewSession = await getSessionWithMessagesServer(sessionId);

// バックエンドの値（'tinyswallow' | 'gpt-4o' | null）をModelName型にマッピング
const sessionModel = reviewSession.model;
let initialSelectedModel: ModelName = MODEL_NAMES.TINYSWALLOW;

if (sessionModel === 'gpt-4o') {
  initialSelectedModel = MODEL_NAMES.GPT4O;
} else if (sessionModel === 'tinyswallow') {
  initialSelectedModel = MODEL_NAMES.TINYSWALLOW;
}

return (
  <CodeReviewClient
    session={session}
    hasApiKey={hasApiKey}
    initialMessages={initialMessages}
    initialSelectedModel={initialSelectedModel} // ← 過去の選択モデルを復元
    recentSessions={recentSessions}
  />
);
```

**重要なポイント**:
- Chat_Sessions.modelカラムには最新のレビュー実行時のモデル名が保存される
- 履歴ページでは過去のセッション情報から初期選択モデルを復元
- バックエンドの値（小文字スネークケース）をフロントエンドの型（ModelName）に安全にマッピング
- 新規レビューページでは`initialSelectedModel`を渡さず、デフォルト値（TinySwallow）を使用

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

**重要**: 全てのページ遷移は`lib/constants.ts`の`ROUTES`定数を使用すること。

```typescript
// ✅ 正しい例
import { ROUTES } from '@/lib/constants';

// ページ遷移
router.push(ROUTES.NEW);
redirect(ROUTES.LOGIN);
<Link href={ROUTES.SETTINGS}>設定</Link>

// 動的ルート
router.push(ROUTES.HISTORY_DETAIL(sessionId));

// ログアウト時の遷移先
signOut({ callbackUrl: ROUTES.NEW }); // ✅ ゲストとして継続利用可能

// ❌ 悪い例（ハードコーディング禁止）
router.push('/new');
redirect('/login');
```

**利用可能なルート**:
- `ROUTES.HOME`: `/` - ランディングページ
- `ROUTES.LOGIN`: `/login` - ログインページ
- `ROUTES.NEW`: `/new` - 新規レビューページ
- `ROUTES.HISTORY`: `/history` - 履歴一覧
- `ROUTES.HISTORY_DETAIL(id)`: `/history/${id}` - 履歴詳細
- `ROUTES.SETTINGS`: `/settings` - 設定ページ
- `ROUTES.SETTINGS_PROFILE`: `/settings#profile` - 設定（プロフィール）
- `ROUTES.SETTINGS_API_KEYS`: `/settings#api-keys` - 設定（APIキー）
- `ROUTES.SETTINGS_PREFERENCES`: `/settings#preferences` - 設定（環境設定）
- `ROUTES.SETTINGS_SECURITY`: `/settings#security` - 設定（セキュリティ）

**リダイレクトパターン**:
```typescript
// ログアウト時: /new へ（ゲストとして継続利用）
signOut({ callbackUrl: ROUTES.NEW });

// 認証ガード: 未認証ユーザーは /login へ
if (!session) {
  redirect(ROUTES.LOGIN);
}

// ログイン成功時: /new へ
signIn('google', { callbackUrl: ROUTES.NEW });
```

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

**実装前に必読**:
- [README.md](README.md) - 概要、技術スタック、価値提案
- [docs/feature-spec.md](docs/feature-spec.md) - 機能要件、UIフロー
- [docs/processing-flow-spec.md](docs/processing-flow-spec.md) - データフロー、ストレージ戦略、6パターンの処理詳細
- [docs/database-spec.md](docs/database-spec.md) - スキーマ、ER図、制約
- [docs/security-spec.md](docs/security-spec.md) - 認証、暗号化、脅威モデル、プロンプトインジェクション対策
- [docs/security-prompt-injection-patterns.md](docs/security-prompt-injection-patterns.md) - 包括的な攻撃パターンリスト
- [docs/design-spec.md](docs/design-spec.md) - デザインシステム、カラーパレット、MUI実装ガイド
- [docs/infra-spec.md](docs/infra-spec.md) - GCP、Terraform、OpenAI API、運用コスト方針
- [docs/test-spec.md](docs/test-spec.md) - テスト戦略、Playwright、E2Eテスト
- [docs/implementation-guide.md](docs/implementation-guide.md) - 実装ガイド（コード例、セキュリティライブラリ、エラーハンドリング、セットアップ、開発フロー）

## 📚 実装ガイド参照システム

実装時は以下のキーワードで`implementation-guide.md`の該当セクションを素早く検索してください：

### フロントエンド実装
- **ページ構成**: `## 📄 ページ構成` （line: 170）
- **コンポーネント実装**: `// components/ui/Button` （line: 937）
- **エラーハンドリング**: `// hooks/useErrorHandler` （line: 410）
- **XSS対策**: `// lib/security/sanitize` （line: 798）
- **CSRF対策**: `// middleware.ts` （line: 1148）
- **フォームバリデーション**: `// components/features/ApiKeyForm` （line: 666）
- **Monaco Editor**: `// components/features/CodeEditor` （line: 972）
- **NextAuth認証**: `// app/api/auth/[...nextauth]` （line: 1037）

### バックエンド実装
- **FastAPI基本**: `# app/main.py` （line: 1243）
- **APIルーター**: `# app/api/v1/reviews/router` （line: 1315）
- **サービス層**: `# app/services/review_service` （line: 1395）
- **JWT認証**: `# app/core/security` （line: 1988）
- **KMS暗号化**: `# app/services/kms_service` （line: 2072）
- **レート制限**: `# app/core/rate_limiter` （line: 2160）
- **バリデーション**: `# app/core/validators` （line: 1205）

### コード品質・フォーマット
- **Biome設定（JS/TS）**: `// biome.json` （line: 66-95）
- **Biome package.json**: `// package.json scripts` （line: 99-109）
- **Ruff設定（Python）**: `# pyproject.toml` （line: 117-138）
- **Ruff使用方法**: `# インストールと使用方法` （line: 140-147）
- **VSCode設定**: `// .vscode/settings.json` （line: 149-166）

### インフラ・デプロイ
- **Docker構成**: `# docker-compose.yml` （line: 1718）
- **Terraform設定**: `# infrastructure/terraform` （line: 1823）
- **CI/CD**: `# .github/workflows/deploy.yml` （line: 2359）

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

**必須要件**:
- **フォーマッター**: Biome（ESLint + Prettierの代替）
- **関数定義**: アロー関数を使用 `const functionName = () => {}`
- **インデント**: スペース2つ
- **クォート**: シングルクォート
- **セミコロン**: あり
- **保存時自動フォーマット**: 必須

**React/Next.jsコンポーネント配置ルール**:
- **メインコンポーネント（ページコンポーネント）**: ファイル上部に配置
  - 例: `const LoginPage = () => { ... }`
  - 例: `const NewPage = () => { ... }`
- **styled components**: ファイル下部（メインコンポーネントの前）に配置
  - 例: `const FooterLinks = styled(Box)({ ... })`
  - 例: `const GoogleLoginButton = styled('button')({ ... })`
- **アイコンコンポーネント**: ファイル最上部（importの直後）に配置
  - 例: `const GoogleIcon = () => ( <svg>...</svg> )`

**ファイル構成の順序**:
```typescript
// 1. import文
import { useState } from 'react';
import { styled } from '@mui/material/styles';

// 2. アイコンコンポーネント（SVG等）
const GoogleIcon = () => (
  <svg>...</svg>
);

// 3. メインコンポーネント（export default）
const LoginPage = () => {
  const [state, setState] = useState();

  return (
    <Container>
      <StyledButton>ログイン</StyledButton>
    </Container>
  );
};

export default LoginPage;

// 4. styled components（メインコンポーネントの後）
const Container = styled(Box)({
  padding: '24px',
});

const StyledButton = styled('button')({
  backgroundColor: '#3B82F6',
});
```

**コード例（正しい配置）**:
```typescript
// 正しい例
const handleReview = async (code: string): Promise<ReviewResponse> => {
  if (!code || code.length > MAX_LENGTH) {
    throw new Error('Invalid code length');
  }
  return await reviewService.execute(code);
};
```

### Python（バックエンド）

**必須要件**:
- **フォーマッター**: Ruff（Black + isort + flake8の代替）
- **行長**: 88文字
- **クォート**: ダブルクォート
- **インデント**: スペース4つ
- **保存時自動フォーマット**: 必須

```python
# 正しい例
async def create_code_review(
    request: CodeReviewRequest,
    db: AsyncSession = Depends(get_db),
) -> CodeReviewResponse:
    """コードレビュー実行"""
    if len(request.code) > MAX_LENGTH:
        raise HTTPException(
            status_code=400, detail="Code exceeds maximum length"
        )
    return await review_service.execute(request)
```

### VSCode設定（推奨）

開発時は以下の設定を使用してください：

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "biomejs.biome",
  "[python]": {
    "editor.defaultFormatter": "charliermarsh.ruff"
  }
}
```

**重要**: コードを保存する際は必ずフォーマッターが適用された状態で保存すること。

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

```
code-review-demo/
├── frontend/              # Next.js 15 (React 19)
│   ├── app/              # App Router
│   │   ├── api/auth/[...nextauth]/ # NextAuth.js
│   │   ├── login/        # ログインページ
│   │   ├── new/          # 新規レビューページ
│   │   ├── history/      # 履歴ページ
│   │   └── settings/     # 設定ページ
│   ├── components/       # 再利用可能コンポーネント
│   │   ├── features/    # ページ固有の機能コンポーネント（⭐重要）
│   │   │   ├── new/     # /newページ専用コンポーネント
│   │   │   ├── settings/ # /settingsページ専用コンポーネント
│   │   │   └── shared/  # 複数ページで共有するコンポーネント
│   │   ├── layout/      # レイアウトコンポーネント（Header, Sidebar）
│   │   └── ui/          # 汎用UIコンポーネント
│   ├── types/            # TypeScript型定義
│   ├── tests/            # Vitestテスト
│   ├── e2e/              # Playwright E2Eテスト
│   ├── biome.json        # Biomeフォーマッター設定
│   └── package.json
│
├── backend/              # FastAPI
│   ├── app/
│   │   ├── api/v1/       # APIルーター
│   │   ├── core/         # セキュリティ、設定
│   │   ├── models/       # SQLAlchemyモデル
│   │   ├── services/     # ビジネスロジック
│   │   └── main.py       # FastAPIエントリーポイント
│   ├── alembic/          # DBマイグレーション
│   ├── tests/            # pytestテスト
│   ├── pyproject.toml    # Ruff設定
│   └── requirements.txt
│
├── mockups/              # HTMLモックアップ
│   ├── assets/css/design-tokens.css  # デザイントークン
│   ├── index.html        # ランディングページ
│   ├── new-page.html     # メインUI
│   ├── history-list.html # 履歴一覧
│   ├── login.html        # ログイン
│   ├── settings.html     # 設定
│   └── README.md         # モックアップ仕様
│
├── docs/                 # 仕様書
│   ├── feature-spec.md
│   ├── database-spec.md
│   ├── security-spec.md
│   ├── design-spec.md
│   ├── implementation-guide.md
│   └── ...
│
├── docker-compose.yml    # PostgreSQL 15
├── TASKS.md             # GitHub Issues連携タスク管理
├── CLAUDE.md            # このファイル
└── README.md            # プロジェクト概要
```

### フロントエンド components/features/ アーキテクチャ（重要）

**⭐ 設計原則**: ページ単位でコンポーネントを整理（機能単位ではない）

**ディレクトリ構成（Phase 11で再編成済み）**:
```
frontend/components/features/
├── new/              # /newページ専用コンポーネント
│   ├── banner/       # ApiKeyBanner, OfflineBanner
│   ├── chat/         # ChatMessages, ReviewResult
│   ├── downloader/   # TinySwallowDownloader
│   ├── empty/        # EmptyState
│   ├── input/        # CodeInput, InputArea
│   ├── model/        # ModelSelector, ReviewStyleSelector
│   └── index.ts
├── review/           # 共有レビューコンポーネント
│   ├── CodeReviewClient.tsx  # /newと/history/[id]で共有
│   └── index.ts
├── history/          # /historyページ専用コンポーネント
│   ├── empty/        # EmptyState
│   ├── list/         # HistoryItem, HistoryList
│   ├── pagination/   # Pagination
│   └── index.ts
├── settings/         # /settingsページ専用コンポーネント
│   ├── api-key/      # APIキー管理関連
│   ├── layout/       # SettingsLayout, SettingsPageClient, SettingsSidebar
│   ├── preferences/  # PreferencesSection
│   ├── profile/      # ProfileSection
│   └── index.ts
└── shared/           # 複数ページで共有するコンポーネント
    ├── CodeEditor.tsx
    ├── CustomSelect.tsx
    └── index.ts
```

**重要な共有パターン**:
- `CodeReviewClient`: `/new`と`/history/[id]`の両方で使用
  - `/new`: `initialMessages = []`（空の状態でスタート）
  - `/history/[id]`: `initialMessages = [過去のメッセージ]`（SSRで初期表示）
  - 同じUIで異なるデータを表示する設計

**使用例**:
```typescript
// ❌ 悪い例（古い機能ベース構造）
import CodeEditor from '@/components/features/code-editor/CodeEditor';
import ModelSelector from '@/components/features/model-selector/ModelSelector';

// ✅ 良い例（新しいページベース構造）
import { CodeInput, ModelSelector } from '@/components/features/new';
import { CodeEditor } from '@/components/features/shared';
```

**理由**:
- Next.js App Routerのページ構造と一致
- ページ単位でコンポーネントの所有権が明確
- インポートパスがシンプルになる
- 新しいページ追加時にディレクトリを追加するだけで済む

**Server/Client Component 分離パターン**:
```typescript
// app/new/page.tsx (Server Component)
export default async function NewPage() {
  const session = await getServerSession(authOptions);
  const user = await getUser(session.user.id); // サーバーサイドでユーザーデータ取得

  return <NewPageClient session={session} hasApiKey={!!user.openai_api_key_encrypted} />;
}

// app/new/NewPageClient.tsx (Client Component)
'use client';
import { EmptyState, ChatMessages, InputArea } from '@/components/features/new';

export default function NewPageClient({ session, hasApiKey }) {
  // クライアントサイドのインタラクション処理
}
```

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

## 📋 GitHub Issues連携とワークフローコマンド

このプロジェクトはGitHub Issuesでタスク管理を行い、専用のワークフローコマンドを提供しています。

### 重要なワークフローコマンド

**`/merge`** - PRマージ後のローカル環境同期
- mainブランチへの切り替え
- リモートの変更をプル
- マージ済みブランチの削除
- 使用タイミング: PRがGitHubでマージされた直後

**`/sync`** - GitHub Issues ↔ TASKS.md同期
- task-managerエージェントを起動
- GitHub Issuesの状態をTASKS.mdに反映
- 進捗率の自動計算
- 使用タイミング: Issue状態変更後、定期的な進捗確認時

**`/pr`** - Pull Request作成支援
- 変更内容の自動分析
- PRタイトルと説明文の生成
- GitHub CLIでのPR作成

### GitHub CLIコマンド

```bash
# Issue管理
gh issue list --state all --limit 50
gh issue view <number>
gh issue close <number> --comment "Phase完了: PR #XX でマージ済み"

# PR管理
gh pr list --state all
gh pr view <number>
gh pr create --title "タイトル" --body "説明"
```

詳細は [TASKS.md](TASKS.md) を参照してください。

---

## 開発コマンド

### 環境セットアップ（Phase 0-1 - 完了済み）

```bash
# 開発ブランチ作成
git checkout -b feature/mvp-local-development

# Node.js / Python / Docker 確認
node -v        # 18+
python --version  # 3.11+
docker --version

# PostgreSQL 起動（Docker Compose）
docker-compose up -d

# フロントエンド初期化
npx create-next-app@latest frontend
cd frontend
npm install @mui/material @emotion/react @emotion/styled
npm install @monaco-editor/react next-auth@beta
npm install dompurify @types/dompurify zod react-markdown
npm install @edge-csrf/nextjs

# バックエンド初期化
cd ../backend
pip install fastapi uvicorn sqlalchemy[asyncio] asyncpg alembic
pip install python-jose slowapi openai
pip install pytest pytest-asyncio pytest-cov

# Biome（フロントエンド）
cd ../frontend
npm install --save-dev @biomejs/biome

# Ruff（バックエンド）
cd ../backend
pip install ruff
```

### 日常的な開発コマンド

#### クイックスタート（3ターミナル）

```bash
# Terminal 1: PostgreSQL
docker-compose up -d

# Terminal 2: バックエンド
cd backend && source venv/bin/activate && uvicorn app.main:app --reload

# Terminal 3: フロントエンド
cd frontend && npm run dev
```

#### よく使うコマンド

```bash
# コードフォーマット（保存時自動実行推奨）
cd frontend && npm run format    # Biome (JS/TS)
cd backend && ruff format .      # Ruff (Python)

# リント＆修正
cd frontend && npm run lint      # Biome check + fix
cd frontend && npm run check     # Biome check only

# テスト実行
cd frontend && npm run test:e2e:smoke  # Playwright smoke tests
cd backend && pytest                    # All backend tests
cd backend && pytest --cov=app --cov-report=html  # With coverage

# TypeScript型チェック
cd frontend && npx tsc --noEmit

# GitHub Issues同期
gh issue list --state all --limit 50
gh issue close <number> --comment "Phase完了: PR #XX でマージ済み"
```

**フロントエンド（Next.js）**:
```bash
cd frontend

# 開発サーバー起動
npm run dev              # http://localhost:3000

# フォーマット
npm run format           # Biome自動フォーマット

# ビルド
npm run build

# E2Eテスト
npx playwright test --grep "@smoke"
```

**バックエンド（FastAPI）**:
```bash
cd backend

# 開発サーバー起動
uvicorn app.main:app --reload  # http://localhost:8000

# フォーマット
ruff format .            # Python自動フォーマット

# テスト
pytest                   # 全テスト実行
pytest --cov=app --cov-report=html  # カバレッジ

# マイグレーション
alembic revision --autogenerate -m "description"
alembic upgrade head
alembic downgrade -1
```

**データベース（Docker Compose）**:
```bash
# PostgreSQL 起動
docker-compose up -d

# PostgreSQL 停止
docker-compose down

# ログ確認
docker-compose logs -f postgres
```

### よく使うコマンド組み合わせ

```bash
# 全環境起動（3ターミナル）
# Terminal 1:
docker-compose up -d

# Terminal 2:
cd backend && source venv/bin/activate && uvicorn app.main:app --reload

# Terminal 3:
cd frontend && npm run dev
```

### トラブルシューティング

**PostgreSQL接続エラー**:
```bash
# コンテナ状態確認
docker-compose ps

# ログ確認
docker-compose logs -f postgres

# 再起動
docker-compose down && docker-compose up -d
```

**Alembicマイグレーションエラー**:
```bash
# 現在のマイグレーションバージョン確認
alembic current

# マイグレーション履歴確認
alembic history

# 最新版にアップグレード
alembic upgrade head
```

**ポート競合エラー**:
```bash
# ポート使用状況確認
lsof -i :3000  # フロントエンド
lsof -i :8000  # バックエンド
lsof -i :5432  # PostgreSQL

# プロセス終了
kill -9 <PID>
```

---

## 🚀 本番環境ビルド・デプロイ

このセクションでは、GCP Cloud Runへの本番環境デプロイ方法を説明します。

### 📋 デプロイ前の必須確認事項

**1. 環境要件**:
- GCPプロジェクト作成済み
- Cloud SQL（PostgreSQL 15）起動済み
- Secret Manager設定済み（db-password, google-client-id, google-client-secret, nextauth-secret）
- Artifact Registry作成済み（`asia-northeast1-docker.pkg.dev/{PROJECT_ID}/code-review-demo`）
- gcloud CLI認証済み

**2. 環境変数準備**:
```bash
export PROJECT_ID="your-gcp-project-id"
export REGION="asia-northeast1"
export CLOUD_SQL_CONNECTION_NAME="your-connection-name"  # 例: project:region:instance
```

### 🐳 Dockerビルドとプッシュ

**重要**: Cloud RunはAMD64アーキテクチャを要求するため、ARM Mac（M1/M2/M3）では`--platform linux/amd64`フラグが必須です。

#### フロントエンド（Next.js）

```bash
cd frontend

# 1. マルチステージビルド（最適化済み）
docker build --platform linux/amd64 \
  -t asia-northeast1-docker.pkg.dev/${PROJECT_ID}/code-review-demo/code-review-frontend:latest \
  .

# 2. Artifact Registryにプッシュ
docker push asia-northeast1-docker.pkg.dev/${PROJECT_ID}/code-review-demo/code-review-frontend:latest
```

**Dockerfileの構成**（`frontend/Dockerfile`）:
- **Stage 1（deps）**: 依存関係インストール（npm ci）
- **Stage 2（builder）**: Next.js standaloneビルド
- **Stage 3（runner）**: 最小ランタイム（Node.js Alpine、non-rootユーザー）

**最適化ポイント**:
- `.dockerignore`で`node_modules`、`.next`を除外
- Multi-stage buildで最終イメージサイズを削減（約150MB）
- 非rootユーザー（nextjs:nodejs）でセキュリティ強化

#### バックエンド（FastAPI）

```bash
cd backend

# 1. FastAPIコンテナビルド
docker build --platform linux/amd64 \
  -t asia-northeast1-docker.pkg.dev/${PROJECT_ID}/code-review-demo/code-review-backend:latest \
  .

# 2. Artifact Registryにプッシュ
docker push asia-northeast1-docker.pkg.dev/${PROJECT_ID}/code-review-demo/code-review-backend:latest
```

**Dockerfileの構成**（`backend/Dockerfile`）:
- ベースイメージ: Python 3.11-slim
- Alembicマイグレーション対応
- Uvicorn ASGI サーバー（ポート8080）
- docker-entrypoint.sh経由で起動

**docker-entrypoint.sh**（`backend/scripts/docker-entrypoint.sh`）:
```bash
#!/bin/bash
set -e

# 注: マイグレーションは別途手動実行（コールドスタート最適化のため）
# alembic upgrade head

# Uvicorn起動（ポート8080、全インターフェイスバインド）
exec uvicorn app.main:app --host 0.0.0.0 --port 8080
```

### 📦 Cloud Runデプロイ（service.yaml必須）

**重要**: フロントエンドとバックエンドの両方で`service.yaml`を使用してデプロイします。

#### フロントエンド

**service.yaml方式**（`frontend/service.yaml`）:

```bash
cd frontend

# service.yamlを使ってデプロイ
gcloud run services replace service.yaml --region=asia-northeast1
```

**service.yamlの主要設定**（`frontend/service.yaml`）:
```yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: code-review-frontend
  labels:
    cloud.googleapis.com/location: asia-northeast1
spec:
  template:
    metadata:
      annotations:
        autoscaling.knative.dev/minScale: '0'
        autoscaling.knative.dev/maxScale: '10'
    spec:
      containerConcurrency: 80
      timeoutSeconds: 1200
      serviceAccountName: {PROJECT_NUMBER}-compute@developer.gserviceaccount.com

      containers:
        - image: asia-northeast1-docker.pkg.dev/{PROJECT_ID}/code-review-demo/code-review-frontend:latest
          ports:
            - name: http1
              containerPort: 3000

          env:
            - name: NEXTAUTH_URL
              value: 'https://code-review-frontend-{PROJECT_NUMBER}.asia-northeast1.run.app'
            - name: BACKEND_API_URL
              value: 'https://code-review-backend-{PROJECT_NUMBER}.asia-northeast1.run.app'
            - name: NEXTAUTH_SECRET
              valueFrom:
                secretKeyRef:
                  name: nextauth-secret
                  key: latest
            - name: GOOGLE_CLIENT_ID
              valueFrom:
                secretKeyRef:
                  name: google-client-id
                  key: latest
            - name: GOOGLE_CLIENT_SECRET
              valueFrom:
                secretKeyRef:
                  name: google-client-secret
                  key: latest

          resources:
            limits:
              cpu: '1'
              memory: 512Mi

  traffic:
    - percent: 100
      latestRevision: true
```

#### バックエンド

**service.yaml方式**（`backend/service.yaml`）:

```bash
cd backend

# service.yamlを使ってデプロイ
gcloud run services replace service.yaml --region=asia-northeast1
```

**service.yamlの主要設定**（`backend/service.yaml`）:
```yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: code-review-backend
  labels:
    cloud.googleapis.com/location: asia-northeast1
  annotations:
    run.googleapis.com/ingress: all
    run.googleapis.com/ingress-status: all
spec:
  template:
    metadata:
      annotations:
        autoscaling.knative.dev/maxScale: '10'
        # Cloud SQL接続設定
        run.googleapis.com/cloudsql-instances: {PROJECT_ID}:asia-northeast1:codereviewer-db
        # コールドスタート最適化
        run.googleapis.com/startup-cpu-boost: 'true'
    spec:
      containerConcurrency: 80
      timeoutSeconds: 300
      serviceAccountName: {PROJECT_NUMBER}-compute@developer.gserviceaccount.com

      containers:
        - image: asia-northeast1-docker.pkg.dev/{PROJECT_ID}/code-review-demo/code-review-backend:latest
          ports:
            - name: http1
              containerPort: 8080

          env:
            # Cloud SQL接続設定
            - name: CLOUD_SQL_CONNECTION_NAME
              value: {PROJECT_ID}:asia-northeast1:codereviewer-db
            - name: DB_USER
              value: codereviewer
            - name: DB_HOST
              value: /cloudsql/{PROJECT_ID}:asia-northeast1:codereviewer-db
            - name: DB_PORT
              value: '5432'
            - name: DB_NAME
              value: codereviewer_db

            # アプリケーション設定
            - name: APP_NAME
              value: Code Review Backend
            - name: CORS_ORIGINS
              value: https://code-review-frontend-{PROJECT_NUMBER}.asia-northeast1.run.app
            - name: ENVIRONMENT
              value: production

            # Secret Manager参照
            - name: DB_PASSWORD
              valueFrom:
                secretKeyRef:
                  key: latest
                  name: db-password
            - name: NEXTAUTH_SECRET
              valueFrom:
                secretKeyRef:
                  key: latest
                  name: nextauth-secret

            # KMS設定（APIキー暗号化用）
            - name: GCP_PROJECT_ID
              value: {PROJECT_ID}
            - name: GCP_LOCATION
              value: asia-northeast1
            - name: KMS_KEY_RING_NAME
              value: code-review-keyring
            - name: KMS_CRYPTO_KEY_NAME
              value: apikey-encryption-key

          resources:
            limits:
              cpu: '1'
              memory: 512Mi

          # コールドスタート対策
          startupProbe:
            timeoutSeconds: 240
            periodSeconds: 240
            failureThreshold: 1
            tcpSocket:
              port: 8080

  traffic:
    - percent: 100
      latestRevision: true
```

**主要な設定**:
- **startup-cpu-boost**: コールドスタート時にCPUブースト（起動高速化）
- **startupProbe**: 初回起動時の待機時間を最大240秒に設定
- **minScale削除**: デフォルト0（完全スケールダウン可能）

**環境変数の管理方針**:
- **Secret Manager**: 機密情報（DB_PASSWORD、NEXTAUTH_SECRET、Google OAuth認証情報）
- **直接指定**: 非機密情報（URL、DB接続情報、アプリ名）

**Cloud SQL接続**:
- `run.googleapis.com/cloudsql-instances`アノテーションでCloud SQL Proxyを有効化
- UNIXソケット経由で接続（`DB_HOST=/cloudsql/{CONNECTION_NAME}`）
- サービスアカウントに`roles/cloudsql.client`権限が必要

### 🔄 データベースマイグレーション（本番環境）

**重要**: コールドスタート最適化のため、マイグレーションはコンテナ起動時ではなく**デプロイ前に手動実行**します。

#### ローカルからCloud SQLへマイグレーション

**1. Cloud SQL Proxyセットアップ**:
```bash
# Cloud SQL Proxyダウンロード（初回のみ）
curl -o cloud-sql-proxy https://storage.googleapis.com/cloud-sql-connectors/cloud-sql-proxy/v2.8.0/cloud-sql-proxy.darwin.arm64
chmod +x cloud-sql-proxy

# ポート5433でプロキシ起動（ローカルPostgreSQLとポート競合回避）
./cloud-sql-proxy --port 5433 ${CLOUD_SQL_CONNECTION_NAME} &
```

**2. Alembic実行**:
```bash
cd backend

# 環境変数設定（DB_PASSWORDはSecret Managerから取得）
export DB_PASSWORD=$(gcloud secrets versions access latest --secret=db-password)
export DB_HOST=127.0.0.1
export DB_PORT=5433
export DB_USER=codereviewer
export DB_NAME=codereviewer_db

# マイグレーション実行
./scripts/run_migration.sh

# または直接Alembic実行
# alembic upgrade head
```

**3. Cloud SQL Proxy終了**:
```bash
pkill cloud-sql-proxy
```

### 🔐 Secret Manager管理

**シークレットの作成**:
```bash
# DB パスワード
echo -n "your-db-password" | gcloud secrets create db-password --data-file=-

# NextAuth Secret
openssl rand -base64 32 | gcloud secrets create nextauth-secret --data-file=-

# Google OAuth
echo -n "your-google-client-id" | gcloud secrets create google-client-id --data-file=-
echo -n "your-google-client-secret" | gcloud secrets create google-client-secret --data-file=-
```

**シークレットの更新**:
```bash
# 新しいバージョンを追加
echo -n "new-value" | gcloud secrets versions add secret-name --data-file=-

# Cloud Runは自動的に最新バージョン（:latest）を参照
```

**IAM権限設定**:
```bash
# Cloud RunサービスアカウントにSecret Managerアクセス権限を付与
gcloud projects add-iam-policy-binding ${PROJECT_ID} \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### ⚡ デプロイワークフロー（推奨手順）

**方法1: 自動デプロイスクリプト使用**（推奨）

```bash
# フロントエンドデプロイ（Cloud Build + service.yaml）
cd frontend
./scripts/deploy_frontend.sh

# バックエンドデプロイ（Cloud Build + service.yaml + マイグレーション）
cd ../backend
./scripts/deploy_backend.sh
```

**方法2: 手動デプロイ**

```bash
# 1. mainブランチを最新化
git checkout main
git pull origin main

# 2. フロントエンドビルド・デプロイ
cd frontend
docker build --platform linux/amd64 -t asia-northeast1-docker.pkg.dev/${PROJECT_ID}/code-review-demo/code-review-frontend:latest .
docker push asia-northeast1-docker.pkg.dev/${PROJECT_ID}/code-review-demo/code-review-frontend:latest
gcloud run services replace service.yaml --region=asia-northeast1

# 3. バックエンドビルド・デプロイ
cd ../backend
docker build --platform linux/amd64 -t asia-northeast1-docker.pkg.dev/${PROJECT_ID}/code-review-demo/code-review-backend:latest .
docker push asia-northeast1-docker.pkg.dev/${PROJECT_ID}/code-review-demo/code-review-backend:latest
gcloud run services replace service.yaml --region=asia-northeast1

# 4. DBマイグレーション（必要な場合）
./scripts/run_migration.sh

# 5. 動作確認
curl https://code-review-frontend-{PROJECT_NUMBER}.asia-northeast1.run.app/
curl https://code-review-backend-{PROJECT_NUMBER}.asia-northeast1.run.app/health
```

**デプロイスクリプトの利点**:
- Cloud Buildを使用して高速ビルド（e2-highcpu-8マシン）
- service.yamlを自動適用
- マイグレーション自動実行（バックエンドのみ）
- エラーハンドリング完備

### 🔧 トラブルシューティング

#### 1. アーキテクチャミスマッチエラー

**エラー**: `exec format error` または `standard_init_linux.go: exec user process caused: exec format error`

**原因**: ARM Mac（M1/M2/M3）でビルドしたイメージをAMD64のCloud Runで実行しようとしている

**解決策**: 必ず`--platform linux/amd64`フラグを付けてビルド
```bash
docker build --platform linux/amd64 -t image-name .
```

#### 2. Cloud SQL接続エラー

**エラー**: `could not connect to server: Connection refused`

**確認事項**:
- Cloud SQL Proxyの設定が正しいか（`--add-cloudsql-instances`）
- DB_HOSTが`/cloudsql/{CONNECTION_NAME}`になっているか
- サービスアカウントにCloud SQL Client権限があるか

**解決策**:
```bash
# サービスアカウントに権限付与
gcloud projects add-iam-policy-binding ${PROJECT_ID} \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/cloudsql.client"
```

#### 3. メモリ不足エラー

**エラー**: `Memory limit exceeded`

**解決策**: メモリ制限を増やす
```bash
gcloud run services update code-review-frontend --memory=1Gi --region=${REGION}
```

#### 4. コールドスタートが遅い

**原因**: Alembicマイグレーションがコンテナ起動時に実行されている

**解決策**: docker-entrypoint.shからマイグレーション実行を削除し、デプロイ前に手動実行（既に実装済み）

#### 5. OAuth認証エラー

**エラー**: `redirect_uri_mismatch`

**確認事項**:
- Google Cloud ConsoleのOAuth同意画面で承認済みのリダイレクトURIに`https://your-frontend-url.run.app/api/auth/callback/google`が登録されているか
- フロントエンドの`NEXTAUTH_URL`環境変数が正しいか

#### 6. CORS エラー

**エラー**: `Access to fetch at 'https://backend-url' from origin 'https://frontend-url' has been blocked by CORS policy`

**解決策**: バックエンドの`CORS_ORIGINS`環境変数にフロントエンドURLを追加
```bash
gcloud run services update code-review-backend \
  --update-env-vars="CORS_ORIGINS=https://code-review-frontend-xxx.run.app" \
  --region=${REGION}
```

### 📚 詳細ドキュメント参照

**包括的な情報**:
- [docs/gcp-deployment-guide.md](docs/gcp-deployment-guide.md) - 1600行超の完全ガイド
  - GCPプロジェクト初期セットアップ
  - Cloud SQL詳細設定
  - Secret Manager運用
  - Terraform準備
  - 30+ トラブルシューティング項目

**クイックリファレンス**:
- [deploy.md](deploy.md) - よく使うコマンド一覧

**Dockerファイル**:
- `frontend/Dockerfile` - Next.js multi-stage build
- `backend/Dockerfile` - FastAPI container
- `backend/scripts/docker-entrypoint.sh` - Uvicorn起動スクリプト

**デプロイ設定（service.yaml）**:
- `frontend/service.yaml` - フロントエンドCloud Run設定
- `backend/service.yaml` - バックエンドCloud Run設定（Cloud SQL、KMS含む）

**デプロイスクリプト**:
- `frontend/scripts/deploy_frontend.sh` - フロントエンド自動デプロイ
- `backend/scripts/deploy_backend.sh` - バックエンド自動デプロイ + マイグレーション
- `backend/scripts/run_migration.sh` - データベースマイグレーション単独実行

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
- **実装範囲**: フロントエンドオンリー（バックエンド・インフラは別途指示がある場合のみ）
- **Styled Componentsネーミング**: 説明的なコメントは不要。内容の分かる明確なネーミングとすること（例: `HeaderBox`, `KeyIcon`, `LoadingBox`）
  - ただし、機能上の特記事項がある場合のみコメントで記載（例: sticky position、独立スクロール、z-index制御など）
- **Provider集約**: ThemeProvider、SessionProviderなど全てのProviderは`app/providers.tsx`に集約し、ページ全体に反映されるようにする
- **Git管理**: 適切にコミットを行い、意味のある単位で変更を管理する（例: "feat: Add styled components to ApiKeySection", "refactor: Remove all sx props from settings page"）
- **Mockup準拠検証**: 実装完了後、`mockups/`ディレクトリの対象ページHTMLを確認し、レスポンシブを含めデザイン通りに実装されているか確認する
  - 相違が無くなるまで確認と修正を繰り返す
  - 特にモバイル（`theme.breakpoints.down('sm')`）での表示を必ず確認
- **実装ルール遵守**: 全ての実装完了後、エージェントへの指示と実装ガイドを確認し、指定された実装ルールに完全に従っているか検証する
  - 違反があれば即座に修正し、完全に指示に従うまで修正を繰り返す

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

**実行方法**:
```bash
/implement feature/code-review-page
→ フロント+バック+DB+セキュリティを一括実装
→ 自動的にspec-guardian → test-guardian実行
→ 全サイクル完了後に解説と動作確認手順を提示
```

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

**実行タイミング**:
- implementation-agent完了直後（自動）
- PR作成前
- 仕様書更新後

**出力例**:
```
[❌ 矛盾検出] CodeEditor.tsx:45
  - 仕様書: 最大文字数は1,000文字（デモ版）
  - 実装: maxLength = 500
  - 修正提案: MAX_LENGTH = 1000に変更

[✅ OK] security-spec.md vs backend/services/kms.py
  - AES-256-GCM暗号化が正しく実装されています
```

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
- **必須**: すべてのテストケースに日本語でテストの目的・内容をコメントで記載すること
- **コメント形式**:
  - **Python（pytest）**: docstring（`"""テストの説明"""`）でテスト目的を記載
  - **TypeScript（Vitest/Playwright）**: `// テストの説明` または `/* テストの説明 */` でテスト目的を記載
- **コメント内容**: 「何をテストしているか」「期待される動作」を明確に記載

**テストコメントの例**:

```python
# Python（pytest）の例
@pytest.mark.asyncio
async def test_create_user(db_session: AsyncSession):
    """
    ユーザー作成テスト。
    全フィールド（email, name, image, openai_api_key）を持つユーザーを作成し、
    UUID自動生成、タイムスタンプ自動設定が正しく動作するか検証する。
    """
    user = User(
        email="test@example.com",
        name="Test User",
        image="https://example.com/avatar.png",
        openai_api_key="sk-test-key-123",
    )

    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)

    # UUID自動生成を検証
    assert user.id is not None
    assert isinstance(user.id, uuid.UUID)

    # フィールド値を検証
    assert user.email == "test@example.com"
    assert user.name == "Test User"
    assert user.openai_api_key == "sk-test-key-123"

    # タイムスタンプ自動設定を検証
    assert user.created_at is not None
    assert user.updated_at is not None
    assert user.deleted_at is None
```

```typescript
// TypeScript（Vitest）の例
describe('CodeEditor', () => {
  test('最大文字数制限を超えた場合、エラーメッセージを表示する', async () => {
    // 最大文字数（1,000文字）を超える入力をシミュレート
    const longCode = 'a'.repeat(1001);
    const { getByRole, getByText } = render(<CodeEditor />);

    const editor = getByRole('textbox');
    await userEvent.type(editor, longCode);

    // エラーメッセージが表示されることを検証
    expect(getByText('コードは1,000文字以内で入力してください')).toBeInTheDocument();
  });
});
```

**テスト実行**:
```bash
# フロントエンド
npm run test              # Vitest単体テスト
npm run test:e2e          # Playwright E2E（@smoke）
npm run test:coverage     # カバレッジレポート

# バックエンド
pytest --cov=app --cov-report=html
pytest tests/security/test_prompt_injection.py
```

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

## 📍 cSpell辞書（技術用語）

TASKS.mdやコード内で使用される技術用語のスペルチェック除外リスト:

```json
{
  "words": [
    "pycache", "fastapi", "uvicorn", "pyproject", "sqlalchemy", "asyncio",
    "asyncpg", "NEXTAUTH", "nextauth", "Pydantic", "slowapi", "pytest",
    "conftest", "alembic", "biome", "biomejs"
  ]
}
```

---

## 将来の拡張（MVP外）

- **差分比較機能**: Monaco Diff Viewerによる改善前後のコード並列表示（Phase 15-16で実装予定）
- **Phase 20-21**: GCP移行 + Terraform化（APIキーKMS暗号化、Cloud Run/Cloud SQL本番デプロイ）
- データベースセッション（JWTから移行）- 即座の無効化対応
- セッション共有機能 - チームコラボレーション
- プロンプトテンプレート
- チーム機能
- Read Replica、接続プール（PgBouncer）
- Point-in-Time Recovery（PITR）
- High Availability（HA）構成
- マテリアライズドビュー（分析用）
- パフォーマンステスト（Load, Stress, Spike, Endurance, Volume, Scalability）
- プロンプトインジェクション L2防御（11カテゴリパターン検出）
