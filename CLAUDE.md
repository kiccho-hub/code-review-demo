# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

**デュアルLLM対応AIコードレビューアプリケーション**：オンデバイスTinySwallow-1.5B（WebAssembly）とクラウドベースOpenAI GPT-4oの両方をサポート。商談用MVPデモとして設計され、最大100ユーザー、月間約100リクエストを想定。

**リポジトリ**: https://github.com/kiccho-hub/code-review-demo

**現在の開発状態**: Phase 12準備中（Phase 0-11完了）
- ✅ 完了: Phase 0-11（環境セットアップ〜TinySwallow統合）
- ⏳ 未着手: Phase 12-19（データ永続化〜本番テスト）
- 📍 次: Phase 12（データ永続化 - Issue #25）
- 📊 進捗率: 60% (12/20 Issues完了)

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
- IndexedDBによるモデル永続化（約1.5GB）
- ストリーミング生成対応
- 用途: 機密コード、オフライン環境、頻繁なレビュー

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
| 5 | ログイン | オフライン | TinySwallow | ❌ | ⏸️ 将来実装（LocalStorage） | ❌ 未実装 |
| 6 | ログイン | オフライン | GPT-4o | ❌ | ⏸️ 将来実装（LocalStorage） | ❌ 未実装 |

**データ保存戦略（MVP版）**:
- **ゲストユーザー**: データ保存なし（ページリロードで消えてOK、プライバシー重視）
- **ログインユーザー（オンライン）**: DB保存のみ（サーバー永続化、複数デバイス同期）
- **ログインユーザー（オフライン）**: 保存なし（オンライン復帰後に新規保存）
- **将来の拡張（⏸️ MVP外）**: オフライン時LocalStorage一時保存 → オンライン復帰時DB同期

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

### ストリーミングレスポンスパース（StreamParser）

**アーキテクチャ**: AIのストリーミングレスポンスを段階的にパースし、レビュー本文とコードを分離する。

**主要機能**:
- **リアルタイム表示**: `CONTENT_START` から `CODE_START` までをストリーミング中に表示
- **完了後パース**: `CODE_END` 検出後、位置ベースで完全パース
- **柔軟なマーカー検出**: `#{1,4}\s*MARKER\s*#{1,4}` パターンで多様な出力形式に対応
- **コードブロック自動除去**: ` ```javascript ... ``` ` から純粋なコードのみ抽出

**実装パターン（`lib/services/streamParser.ts`）**:

```typescript
/**
 * 柔軟なマーカー検出（#の数、スペースの有無に対応）
 * 例: ###CONTENT_START###, ## CONTENT_START ##, #### CONTENT_START ####
 */
private findMarkerPosition(text: string, marker: string): number {
  const pattern = new RegExp(`#{1,4}\\s*${marker}\\s*#{1,4}`);
  const match = text.match(pattern);
  return match && match.index !== undefined ? match.index : -1;
}

/**
 * 位置ベースでコンテンツを抽出（正規表現のキャプチャグループより確実）
 */
public parseComplete(response: string): {
  content: string;
  code?: string;
  isComplete: boolean;
} {
  const contentStartPos = this.findMarkerPosition(response, 'CONTENT_START');
  const contentEndPos = this.findMarkerPosition(response, 'CONTENT_END');

  if (contentStartPos !== -1 && contentEndPos !== -1) {
    const markerLength = this.getMarkerLength(
      response.substring(contentStartPos),
      'CONTENT_START'
    );
    const actualStart = contentStartPos + markerLength;
    content = response.substring(actualStart, contentEndPos).trim();
  }

  // CODE部分も同様に抽出し、コードブロック記号を除去
  if (codeStartPos !== -1 && codeEndPos !== -1) {
    // ... 位置ベース抽出 ...
    code = this.removeCodeBlockMarkers(code);
  }

  return { content, code, isComplete: true };
}

/**
 * コードブロック記号（```）の自動除去
 */
private removeCodeBlockMarkers(code: string): string {
  let cleaned = code.replace(/^```[a-z]*\n/i, '');  // 先頭の```言語名を除去
  cleaned = cleaned.replace(/\n```\s*$/, '');       // 末尾の```を除去
  return cleaned.trim();
}
```

**プロンプトエンジニアリング戦略**:

**レビューモード**: 構造化出力（固定フォーマット必須）
```typescript
【出力形式】
以下の形式で出力してください:

### CONTENT_START ###
## 📋 分析概要
（コード全体の簡潔な評価）

## ❌ 問題点
- （箇条書き）

## ✅ 改善提案
- （箇条書き）

## 🌟 良い点
- （箇条書き）
### CONTENT_END ###

### CODE_START ###
（改善後のコード全文）
### CODE_END ###
```

**チャットモード**: ガイドライン方式（ユーザー指示を最優先）
```typescript
【出力形式のガイドライン】
以下の形式を使用することで、回答が適切に表示されます:

### CONTENT_START ###
（ユーザーの質問に即した回答。質問の指示（行数、形式など）に必ず従ってください。）
### CONTENT_END ###

（改善後のコードを提示する場合のみ、以下を追加）
### CODE_START ###
（Original Codeの改善後のコード全文）
### CODE_END ###

【重要なルール】
1. ユーザーの質問の指示（「5行で」「3つのポイントで」など）を最優先で守ること
2. 改善後のコードがない場合は、CODE部分を省略してCONTENT部分のみ出力すること
```

**WebLLM API制約**:
```typescript
// ❌ 間違い: assistantロールのprefillingメッセージを含む
const messagesForAI = [
  { role: 'user', content: prompt },
  { role: 'assistant', content: '### CONTENT_START ###' }, // エラー発生
];

// ✅ 正しい: 最後のメッセージは必ずuser/toolロール
const messagesForAI = [
  { role: 'user' as const, content: prompt },
];
// WebLLMは最後のメッセージがuserまたはtoolロールである必要がある
```

**トラブルシューティング**:

| 問題 | 原因 | 解決策 |
|-----|------|--------|
| `MessageOrderError: Last message should be from 'user' or 'tool'` | assistantロールのprefillingメッセージが最後 | prefillingメッセージを削除 |
| CODEセクションがパースされない | マーカー検出パターンの不一致 | 柔軟な正規表現 `#{1,4}\s*MARKER\s*#{1,4}` を使用 |
| コードに ` ``` ` が含まれる | コードブロック記号の除去漏れ | `removeCodeBlockMarkers()` を適用 |
| チャットモードで指示を無視 | 固定フォーマット要求が強すぎる | 「ガイドライン」方式に変更し、ユーザー指示を最優先 |

**デバッグ方法**:
```typescript
// streamParser.ts にはデバッグログが実装済み
console.log('🔍 [StreamParser] parseComplete called');
console.log('📍 CONTENT_START position:', contentStartPos);
console.log('✂️ Content extracted length:', content.length);

// 本番環境では条件付きログに変更可能
if (process.env.NODE_ENV === 'development') {
  console.log('Debug info...');
}
```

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
- [docs/implementation-guide.md](docs/implementation-guide.md) - 実装ガイド（コード例、セキュリティライブラリ、エラーハンドリング）
- [docs/development-guide.md](docs/development-guide.md) - セットアップ、開発フロー（未実装）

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

**Phase 11: TinySwallow統合（Issue #24）** - 次のタスク

**Phase 10完了内容（PR #48）**:
- ✅ 言語自動判定機能（detectLanguage.ts - 6言語対応）
- ✅ レビュースタイル選択機能（ReviewStyleSelector.tsx - review/explain切替）
- ✅ CustomSelectパターン統一（ModelSelector、ReviewStyleSelector）
- ✅ コード削減: 311行（42%削減）
  - ModelSelector: 309 → 54行（82%削減）
  - ReviewStyleSelector: 85 → 34行（60%削減）
- ✅ モバイルUX最適化（サイドバーデフォルト閉、入力フォーム高さ調整）
- ⏸️ 差分比較機能は将来開発に移行（MVP版では未実装）

**Phase 9完了内容（PR #47）**:
- ✅ Theme Typography統合（41コンポーネント対応）
- ✅ モデル選択機能（TinySwallow / GPT-4o）
- ✅ ネットワーク状態管理
- ✅ ルート管理の一元化（`lib/constants.ts`）
- ✅ ログアウト時の遷移先修正（/login → /new）

**⚠️ 実装時の注意**:
- `mockups/`ディレクトリのHTMLモックアップを厳密に参照
- 全てのProviderは`app/providers.tsx`に集約済み
- Biomeフォーマット適用（アロー関数、シングルクォート、セミコロンあり）
- Styled Componentsは説明的なネーミング、sxは単一プロパティのみ
- ページ遷移は必ず`ROUTES`定数を使用

詳細は [GitHub Issue #24](https://github.com/kiccho-hub/code-review-demo/issues/24) を参照してください。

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
