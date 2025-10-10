# デザイン仕様書

## 📋 目次

- [概要](#概要)
- [デザインコンセプト](#デザインコンセプト)
- [カラーパレット](#カラーパレット)
- [タイポグラフィ](#タイポグラフィ)
- [デザイントークン](#デザイントークン)
- [レイアウトシステム](#レイアウトシステム)
- [ユーザーフロー](#ユーザーフロー)
- [アクセシビリティ](#アクセシビリティ)
- [レスポンシブデザイン](#レスポンシブデザイン)
- [MUI実装ガイド](#mui実装ガイド)
- [アイコンシステム](#アイコンシステム)

---

## 🎨 概要

### デザインの基本方針

**新興AI企業のモダンでシンプルな近未来デザイン**をコンセプトに、以下の原則に基づいて設計：

- **シンプルさ優先**: 複雑さを排除し、ユーザーが迷わない直感的なUI
- **情報の階層化**: 重要な情報を明確に、補助的な情報は控えめに
- **一貫性**: 全画面で統一されたデザイン言語
- **アクセシビリティ**: WCAG 2.1 AAレベルを目標
- **パフォーマンス**: 軽量でレスポンシブなデザイン

---

## 💡 デザインコンセプト

### テーマ：「Intelligent Minimalism（知的ミニマリズム）」

AIの高度さとシンプルさの共存を表現。

#### デザインキーワード

- **クリーンでモダン**: 余白を活かしたスペーシング
- **テクノロジー感**: グラデーション、ソフトシャドウ、ガラスモーフィズム
- **信頼性**: 落ち着いたカラーパレット、明確なコントラスト
- **親しみやすさ**: 柔らかいボーダーラディウス、適度なアニメーション

---

## 🎨 カラーパレット

### プライマリカラー（Primary）

**役割**: ブランドアイデンティティ、CTA、重要なアクション

```css
/* Deep Blue (ディープブルー) - メインブランドカラー */
--color-primary-900: #0A1929;  /* 最も濃い、ヘッダー背景 */
--color-primary-800: #132F4C;  /* ダークモード背景 */
--color-primary-700: #1E4976;  /* アクティブ状態 */
--color-primary-600: #2D5F99;  /* ホバー状態 */
--color-primary-500: #3B82F6;  /* メインアクション（ボタン、リンク） */
--color-primary-400: #60A5FA;  /* ライト状態 */
--color-primary-300: #93C5FD;  /* 非アクティブ */
--color-primary-200: #BFDBFE;  /* 背景アクセント */
--color-primary-100: #DBEAFE;  /* 薄い背景 */
--color-primary-50:  #EFF6FF;  /* 最も薄い背景 */
```

---

### セカンダリカラー（Secondary）

**役割**: アクセント、モデル切り替え、補助的なアクション

```css
/* Violet (バイオレット) - AI/技術を表現 */
--color-secondary-900: #4C1D95;
--color-secondary-800: #5B21B6;
--color-secondary-700: #6D28D9;
--color-secondary-600: #7C3AED;
--color-secondary-500: #8B5CF6;  /* メインアクセント */
--color-secondary-400: #A78BFA;
--color-secondary-300: #C4B5FD;
--color-secondary-200: #DDD6FE;
--color-secondary-100: #EDE9FE;
--color-secondary-50:  #F5F3FF;
```

---

### ニュートラルカラー（Neutral/Gray）

**役割**: テキスト、ボーダー、背景

```css
/* Cool Gray (クールグレイ) - 青みがかったグレー */
--color-neutral-900: #0F172A;  /* 主要テキスト */
--color-neutral-800: #1E293B;  /* 副次テキスト */
--color-neutral-700: #334155;  /* 補助テキスト */
--color-neutral-600: #475569;  /* プレースホルダー */
--color-neutral-500: #64748B;  /* 無効化テキスト */
--color-neutral-400: #94A3B8;  /* ボーダー（濃） */
--color-neutral-300: #CBD5E1;  /* ボーダー（標準） */
--color-neutral-200: #E2E8F0;  /* ボーダー（薄） */
--color-neutral-100: #F1F5F9;  /* 背景（薄） */
--color-neutral-50:  #F8FAFC;  /* 背景（最薄） */
```

---

### セマンティックカラー（Semantic）

**役割**: 状態表示、フィードバック

```css
/* Success (成功) */
--color-success-700: #15803D;
--color-success-600: #16A34A;
--color-success-500: #22C55E;  /* メイン */
--color-success-100: #DCFCE7;
--color-success-50:  #F0FDF4;

/* Warning (警告) */
--color-warning-700: #B45309;
--color-warning-600: #D97706;
--color-warning-500: #F59E0B;  /* メイン */
--color-warning-100: #FEF3C7;
--color-warning-50:  #FFFBEB;

/* Error (エラー) */
--color-error-700: #B91C1C;
--color-error-600: #DC2626;
--color-error-500: #EF4444;  /* メイン */
--color-error-100: #FEE2E2;
--color-error-50:  #FEF2F2;

/* Info (情報) */
--color-info-700: #0369A1;
--color-info-600: #0284C7;
--color-info-500: #0EA5E9;  /* メイン */
--color-info-100: #E0F2FE;
--color-info-50:  #F0F9FF;
```

---

### 特殊カラー（Special）

**役割**: グラデーション、ガラスモーフィズム

```css
/* Gradient (グラデーション) */
--gradient-primary: linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%);
--gradient-secondary: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%);
--gradient-dark: linear-gradient(180deg, #0A1929 0%, #132F4C 100%);

/* Glass Morphism (ガラスモーフィズム) */
--glass-bg: rgba(255, 255, 255, 0.1);
--glass-border: rgba(255, 255, 255, 0.2);
--glass-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.15);
--backdrop-blur: blur(10px);
```

---

## 📝 タイポグラフィ

### フォントファミリー

```css
/* 主要フォント - システムフォント（軽量・高速） */
--font-family-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto',
                    'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans',
                    'Droid Sans', 'Helvetica Neue', sans-serif;

/* コードフォント - モノスペース */
--font-family-mono: 'SF Mono', 'Monaco', 'Inconsolata', 'Fira Code',
                    'Droid Sans Mono', 'Source Code Pro', monospace;
```

---

### フォントサイズ

```css
/* Type Scale (1.250 - Major Third) */
--font-size-xs:   0.75rem;   /* 12px - キャプション、補足 */
--font-size-sm:   0.875rem;  /* 14px - 小さいテキスト */
--font-size-base: 1rem;      /* 16px - 標準テキスト */
--font-size-lg:   1.125rem;  /* 18px - 強調テキスト */
--font-size-xl:   1.25rem;   /* 20px - サブ見出し */
--font-size-2xl:  1.5rem;    /* 24px - 見出し3 */
--font-size-3xl:  1.875rem;  /* 30px - 見出し2 */
--font-size-4xl:  2.25rem;   /* 36px - 見出し1 */
--font-size-5xl:  3rem;      /* 48px - ヒーロータイトル */
```

---

### フォントウェイト

```css
--font-weight-light:   300;
--font-weight-normal:  400;
--font-weight-medium:  500;
--font-weight-semibold: 600;
--font-weight-bold:    700;
```

---

### 行間（Line Height）

```css
--line-height-tight:  1.25;  /* 見出し */
--line-height-normal: 1.5;   /* 本文 */
--line-height-relaxed: 1.75; /* 長文 */
```

---

### レタースペーシング

```css
--letter-spacing-tight:  -0.025em;
--letter-spacing-normal:  0em;
--letter-spacing-wide:    0.025em;
```

---

## 🎯 デザイントークン

### スペーシング

```css
/* 8pxベースのスペーシングシステム */
--spacing-0:   0;
--spacing-1:   0.25rem;  /* 4px */
--spacing-2:   0.5rem;   /* 8px */
--spacing-3:   0.75rem;  /* 12px */
--spacing-4:   1rem;     /* 16px */
--spacing-5:   1.5rem;   /* 24px */
--spacing-6:   2rem;     /* 32px */
--spacing-8:   3rem;     /* 48px */
--spacing-10:  4rem;     /* 64px */
--spacing-12:  6rem;     /* 96px */
--spacing-16:  8rem;     /* 128px */
```

---

### ボーダーラディウス

```css
--radius-none: 0;
--radius-sm:   0.25rem;  /* 4px - 小要素 */
--radius-base: 0.5rem;   /* 8px - ボタン、入力欄 */
--radius-md:   0.75rem;  /* 12px - カード */
--radius-lg:   1rem;     /* 16px - モーダル */
--radius-xl:   1.5rem;   /* 24px - 大きなカード */
--radius-full: 9999px;   /* 完全な円形 */
```

---

### シャドウ

```css
/* Soft Shadows - より柔らかく自然な影 */
--shadow-xs:  0 1px 2px 0 rgba(0, 0, 0, 0.05);
--shadow-sm:  0 2px 4px -1px rgba(0, 0, 0, 0.06),
              0 1px 2px -1px rgba(0, 0, 0, 0.06);
--shadow-base: 0 4px 6px -1px rgba(0, 0, 0, 0.08),
               0 2px 4px -1px rgba(0, 0, 0, 0.06);
--shadow-md:  0 10px 15px -3px rgba(0, 0, 0, 0.08),
              0 4px 6px -2px rgba(0, 0, 0, 0.05);
--shadow-lg:  0 20px 25px -5px rgba(0, 0, 0, 0.08),
              0 10px 10px -5px rgba(0, 0, 0, 0.04);
--shadow-xl:  0 25px 50px -12px rgba(0, 0, 0, 0.15);

/* Inner Shadow */
--shadow-inner: inset 0 2px 4px 0 rgba(0, 0, 0, 0.06);

/* Colored Shadows (for hover states) */
--shadow-primary: 0 10px 25px -5px rgba(59, 130, 246, 0.3);
--shadow-secondary: 0 10px 25px -5px rgba(139, 92, 246, 0.3);
```

---

### Z-Index

```css
/* レイヤー管理 */
--z-base:       0;
--z-dropdown:   1000;
--z-sticky:     1020;
--z-fixed:      1030;
--z-modal-backdrop: 1040;
--z-modal:      1050;
--z-popover:    1060;
--z-tooltip:    1070;
--z-notification: 1080;
```

---

### トランジション

```css
/* Duration */
--duration-fast:   150ms;
--duration-base:   200ms;
--duration-slow:   300ms;
--duration-slower: 500ms;

/* Easing */
--ease-in:     cubic-bezier(0.4, 0, 1, 1);
--ease-out:    cubic-bezier(0, 0, 0.2, 1);
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
--ease-sharp:  cubic-bezier(0.4, 0, 0.6, 1);  /* Material Design */

/* Combined */
--transition-base:  all var(--duration-base) var(--ease-in-out);
--transition-color: color var(--duration-base) var(--ease-in-out),
                    background-color var(--duration-base) var(--ease-in-out),
                    border-color var(--duration-base) var(--ease-in-out);
--transition-transform: transform var(--duration-base) var(--ease-out);
```

---

## 📐 レイアウトシステム

### グリッドシステム

```css
/* コンテナ */
max-width: 1440px;
margin: 0 auto;
padding: 0 var(--spacing-6);

/* ブレークポイント */
@media (min-width: 640px)  { /* sm */ }
@media (min-width: 768px)  { /* md */ }
@media (min-width: 1024px) { /* lg */ }
@media (min-width: 1280px) { /* xl */ }
@media (min-width: 1536px) { /* 2xl */ }
```

---

### レイアウトパターン

#### 1. ヘッダー（Header）

```
┌─────────────────────────────────────────┐
│ [Logo]           [モデル選択] [Profile] │
├─────────────────────────────────────────┤
│  height: 64px                          │
│  background: var(--color-primary-900)  │
│  color: white                          │
│  box-shadow: var(--shadow-sm)          │
└─────────────────────────────────────────┘
```

---

#### 2. メインレイアウト（Claude.aiスタイル）

```
┌──────────────────────────────────────────────┐
│ Header (64px)                                │
├──────┬───────────────────────────────────────┤
│ Left │  Main Content (/new or /history/[id]) │
│ Side │                                       │
│ bar  │  - 同じUIを使用                        │
│      │  - 履歴があるかないかの違いのみ         │
│ 280px│  Flexible (min 600px)                 │
│      │                                       │
│ 開閉 │                                       │
│ 可能 │                                       │
└──────┴───────────────────────────────────────┘
```

**左サイドバーの内容**:
- 履歴の上位10件を表示
- プロフィールページへのリンク
- ログイン状態でのみ表示

**レスポンシブ時（< 1024px）**:
- 左サイドバーはハンバーガーメニューで開閉
- モバイルではスワイプで開閉可能

---

#### 3. コードレビュー画面（メインコンテンツ）

```
┌─────────────────────────────────────────┐
│ [モデル選択] [レビュースタイル]          │
├─────────────────────────────────────────┤
│                                         │
│  Monaco Editor                          │
│  (コード入力欄)                          │
│                                         │
│  height: 400px (可変)                   │
├─────────────────────────────────────────┤
│ [コーディングルール選択] [レビュー実行]  │
├─────────────────────────────────────────┤
│                                         │
│  レビュー結果                            │
│  (Markdown表示)                         │
│                                         │
│  Streaming対応                          │
└─────────────────────────────────────────┘
```

---

## 🔄 ユーザーフロー

### 状態別UIフロー

#### ゲスト状態（未ログイン）

```
┌─────────────────────────────────────────┐
│ Header: [Logo] [ログイン]               │
├─────────────────────────────────────────┤
│                                         │
│ モデル: TinySwallow (固定、非表示)      │
│                                         │
│ エディタ: 1〜1,000文字                  │
│                                         │
│ 履歴: 非表示                            │
│                                         │
│ 初回: モデルダウンロードUI表示           │
└─────────────────────────────────────────┘
```

---

#### ログイン + APIキー未登録

```
┌─────────────────────────────────────────┐
│ Header: [Logo] [モデル選択] [Profile]   │
├─────────────────────────────────────────┤
│ ⚠️ バナー: GPT-4oを有効化する           │
│ [APIキーを登録する]                     │
├─────────────────────────────────────────┤
│ モデル: TinySwallow (GPT-4oグレーアウト) │
│                                         │
│ エディタ: 1〜20,000文字                 │
│                                         │
│ 履歴: 表示（サイドバー）                 │
└─────────────────────────────────────────┘
```

---

#### ログイン + APIキー登録済み（理想状態）

```
┌─────────────────────────────────────────┐
│ Header: [Logo] [モデル選択▼] [Profile▼] │
├─────────────────────────────────────────┤
│ モデル: [TinySwallow / GPT-4o] 選択可能  │
│                                         │
│ エディタ: 1〜20,000文字                 │
│                                         │
│ 履歴: 表示（サイドバー）                 │
│                                         │
│ コーディングルール: ドロップダウン選択   │
└─────────────────────────────────────────┘
```

---

#### オフライン状態

```
┌─────────────────────────────────────────┐
│ 🌐 バナー: オフラインモード              │
│ TinySwallowのみ利用可能                 │
├─────────────────────────────────────────┤
│ モデル: TinySwallow (GPT-4o無効)        │
│                                         │
│ 履歴: 読み取り専用                      │
│                                         │
│ 新規保存: 無効                          │
└─────────────────────────────────────────┘
```

---

### ユーザーアクションフロー

#### 1. 初回訪問（ゲスト）

```
訪問
 ↓
TinySwallowダウンロードUI表示
 ↓
[モデルをダウンロード] ボタンクリック
 ↓
プログレスバー表示（65%, 残り2分）
 ↓
ダウンロード完了・SHA-256検証
 ↓
チャットUIに遷移
 ↓
コード入力 → レビュー実行
```

---

#### 2. ログイン（Google OAuth）

```
[ログイン] ボタンクリック
 ↓
Google OAuth画面（別ウィンドウ）
 ↓
アカウント選択
 ↓
認証完了・JWT発行
 ↓
ダッシュボードにリダイレクト
 ↓
全機能利用可能
```

---

#### 3. APIキー登録

```
[APIキーを登録する] ボタンクリック
 ↓
モーダル表示
 ↓
APIキー入力（sk-proj-...）
 ↓
バリデーション（フォーマット確認）
 ↓
OpenAI API疎通確認
 ↓
KMS暗号化 → DB保存
 ↓
トースト通知「APIキーを登録しました」
 ↓
GPT-4o選択可能に
```

---

#### 4. コードレビュー実行

```
コード入力（Monaco Editor）
 ↓
言語自動判定（JavaScript検出）
 ↓
モデル選択（TinySwallow / GPT-4o）
 ↓
レビュースタイル選択（コードレビューモード）
 ↓
コーディングルール選択（ドロップダウン）
 ↓
[レビュー実行] ボタンクリック
 ↓
ローディング表示（Streaming）
 ↓
レビュー結果表示（Markdown）
 ↓
ログイン時: 自動保存 → 履歴に追加
 ↓
[改善案を生成] ボタン表示（問題検出時）
 ↓
改善案表示（Before/After）
 ↓
[コピー] ボタン → クリップボードにコピー
```

---

#### 5. 履歴管理

**サイドバーからのアクセス（上位10件）**:
```
左サイドバー表示
 ↓
履歴上位10件から選択
 ↓
セッションクリック
 ↓
/history/[id]へ遷移（/newと同じUI）
 ↓
コード・レビュー結果表示
 ↓
編集・再レビュー可能
```

**履歴一覧ページからのアクセス（/history）**:
```
/historyページへ遷移
 ↓
最新の履歴から20個ずつ表示
 ↓
ページネーションで過去の履歴を確認
 ↓
フィルタ選択（言語: Python）
 ↓
検索（タイトル: "login"）
 ↓
セッションクリック
 ↓
/history/[id]へ遷移（/newと同じUI）
 ↓
コード・レビュー結果表示
```

---

## ♿ アクセシビリティ

### WCAG 2.1 AA準拠の必須項目

- **カラーコントラスト比**: 通常テキスト4.5:1以上、大きいテキスト3:1以上
- **キーボードナビゲーション**: Tab、Enter/Space、Escキーで全機能操作可能
- **フォーカスインジケーター**: 全インタラクティブ要素に視認可能なフォーカス表示
- **ARIAラベル**: ボタン、入力欄、モーダル、プログレスバーに適切なaria属性
- **エラー表示**: `aria-invalid`と`role="alert"`でエラーを明示
- **動きの制御**: `prefers-reduced-motion`でアニメーション無効化対応
- **セマンティックHTML**: 適切な見出しレベル、ランドマークロール使用

---

## 📱 レスポンシブデザイン

### ブレークポイント（Mobile First）

```css
/* Base: Mobile (< 640px) */
/* Small (sm) - 640px以上: 大きめのスマートフォン */
/* Medium (md) - 768px以上: タブレット、サイドバー表示開始 */
/* Large (lg) - 1024px以上: デスクトップ、3カラムレイアウト */
/* Extra Large (xl) - 1280px以上: 大型デスクトップ */
```

### タッチ対応

- **最小タップサイズ**: 44×44px（iOS/Android推奨）
- **スワイプジェスチャー**: 左スワイプで履歴サイドバー表示、右スワイプで閉じる

---

## 🎬 アニメーション

### マイクロインタラクション

#### ボタンホバー
```css
transform: translateY(-1px);
box-shadow: var(--shadow-primary);
transition: var(--transition-base);
```

#### カードホバー
```css
transform: translateY(-2px);
box-shadow: var(--shadow-md);
border-color: var(--color-primary-200);
```

#### ローディング（Streaming）
```css
@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.loading {
  animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
```

#### タイピングインジケーター
```css
.typing-indicator span {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-primary-500);
  animation: typing 1.4s infinite;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 60%, 100% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-10px);
  }
}
```

---

## 🎨 MUI実装ガイド

### テーマ設定（theme.ts）

MUIのテーマをカスタマイズし、デザイントークンを適用します。

```typescript
import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#3B82F6',
      light: '#60A5FA',
      dark: '#2D5F99',
    },
    secondary: {
      main: '#8B5CF6',
      light: '#A78BFA',
      dark: '#7C3AED',
    },
    error: {
      main: '#EF4444',
    },
    success: {
      main: '#22C55E',
    },
    warning: {
      main: '#F59E0B',
    },
    info: {
      main: '#0EA5E9',
    },
  },
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      'sans-serif',
    ].join(','),
    h1: { fontSize: '2.25rem', fontWeight: 700 },
    h2: { fontSize: '1.875rem', fontWeight: 700 },
    h3: { fontSize: '1.5rem', fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 500 },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 10px 25px -5px rgba(59, 130, 246, 0.3)',
            transform: 'translateY(-1px)',
          },
        },
      },
    },
  },
});

export default theme;
```

---

### Styledコンポーネントパターン

MUIコンポーネントを`styled`でカスタマイズします。

```typescript
import { styled } from '@mui/material/styles';
import { Button, Card, Alert } from '@mui/material';

// ボタンのカスタマイズ
export const PrimaryButton = styled(Button)(({ theme }) => ({
  background: theme.palette.primary.main,
  color: 'white',
  padding: '12px 24px',
  borderRadius: '8px',
  transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    background: theme.palette.primary.dark,
    transform: 'translateY(-1px)',
  },
}));

// カードのカスタマイズ
export const StyledCard = styled(Card)(({ theme }) => ({
  borderRadius: '12px',
  padding: '32px',
  boxShadow: '0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.08)',
    transform: 'translateY(-2px)',
  },
}));
```

---

### メッセージ表示（アイコン付き）

エラー、警告、成功、情報メッセージには必ずアイコンを付けます。

```typescript
import { Alert } from '@mui/material';
import { CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';

// 成功メッセージ
<Alert severity="success" icon={<CheckCircle size={20} />}>
  APIキーを登録しました
</Alert>

// エラーメッセージ
<Alert severity="error" icon={<XCircle size={20} />}>
  コードは1,000文字以内で入力してください
</Alert>

// 警告メッセージ
<Alert severity="warning" icon={<AlertTriangle size={20} />}>
  GPT-4oを有効化するにはAPIキーの登録が必要です
</Alert>

// 情報メッセージ
<Alert severity="info" icon={<Info size={20} />}>
  TinySwallowのみ利用可能です（オフラインモード）
</Alert>
```

---

## 🖼️ アイコンシステム

### アイコンライブラリ: Lucide Icons

**理由**: モダンなデザイン、軽量（SVG）、React対応、カスタマイズ可能

**インストール**:
```bash
npm install lucide-react
```

**サイズ定義**:
```typescript
--icon-xs:   16px
--icon-sm:   20px
--icon-base: 24px
--icon-lg:   32px
--icon-xl:   48px
```

**使用例**:
```typescript
import { Code, History, Settings, Key } from 'lucide-react';

<Code size={24} />
<History size={20} />
<Settings size={24} />
<Key size={20} />
```

---

## 📝 更新履歴

| 日付 | バージョン | 変更内容 |
|-----|----------|---------|
| 2025-10-06 | 1.0.0 | 初版作成 |
