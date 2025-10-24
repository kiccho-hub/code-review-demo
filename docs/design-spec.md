# デザイン仕様書

## 📋 目次

- [概要](#概要)
- [デザインコンセプト](#デザインコンセプト)
- [グローバルテーマ設定](#グローバルテーマ設定)
- [カラーパレット](#カラーパレット)
- [タイポグラフィ](#タイポグラフィ)
- [デザイントークン](#デザイントークン)
- [レイアウトシステム](#レイアウトシステム)
- [レスポンシブデザイン](#レスポンシブデザイン)
- [コンポーネントデザイン](#コンポーネントデザイン)
- [Monaco Editor統合](#monaco-editor統合)
- [アクセシビリティ](#アクセシビリティ)
- [MUI実装ガイド](#mui実装ガイド)

---

## 🎨 概要

### デザインの基本方針

**コードレビューに特化したプロフェッショナルツール**として、以下の原則に基づいて設計：

- **コード中心のUI**: Monaco Editorを中核とした開発者向けインターフェース
- **情報の階層化**: レビュー結果と改善コードの明確な分離
- **効率的なワークフロー**: 表示モード切り替えによる柔軟な作業環境
- **一貫性**: 全画面で統一されたデザイン言語
- **パフォーマンス**: 大規模コードでも軽快に動作

---

## 💡 デザインコンセプト

### テーマ：「Developer-First Intelligence」

開発者の生産性を最大化する、AIによるインテリジェントなコードレビュー体験。

#### デザインキーワード

- **プロフェッショナル**: VS Code/GitHubライクな親しみやすいUI
- **効率的**: 最小限のクリックで最大の価値を提供
- **視認性**: コード差分を明確に表示
- **フレキシブル**: 作業スタイルに応じた表示モード

---

## 🎯 グローバルテーマ設定

### ブレークポイント定義

```typescript
// theme/breakpoints.ts
export const breakpoints = {
  values: {
    xs: 0,      // モバイル
    sm: 480,    // 大型モバイル
    md: 768,    // タブレット
    lg: 1024,   // デスクトップ
    xl: 1280,   // 大型デスクトップ
    xxl: 1536   // ワイドスクリーン
  }
};

// 使用例
const isMobile = useMediaQuery(theme.breakpoints.down('sm'));     // < 480px
const isTablet = useMediaQuery(theme.breakpoints.down('md'));     // < 768px
const isDesktop = useMediaQuery(theme.breakpoints.up('md'));      // >= 768px
```

### レスポンシブフォントサイズ

```typescript
// theme/typography.ts
export const typography = {
  // ベースサイズ（デスクトップ）
  h1: {
    fontSize: '2.25rem',  // 36px
    [theme.breakpoints.down('md')]: {
      fontSize: '1.875rem'  // 30px（タブレット以下）
    },
    [theme.breakpoints.down('sm')]: {
      fontSize: '1.5rem'    // 24px（モバイル）
    }
  },
  h2: {
    fontSize: '1.875rem',  // 30px
    [theme.breakpoints.down('md')]: {
      fontSize: '1.5rem'    // 24px
    },
    [theme.breakpoints.down('sm')]: {
      fontSize: '1.25rem'   // 20px
    }
  },
  body1: {
    fontSize: '1rem',      // 16px
    [theme.breakpoints.down('sm')]: {
      fontSize: '0.875rem'  // 14px（モバイル）
    }
  },
  // Monaco Editor用
  code: {
    fontSize: 14,  // デスクトップ
    [theme.breakpoints.down('md')]: {
      fontSize: 13  // タブレット
    },
    [theme.breakpoints.down('sm')]: {
      fontSize: 12  // モバイル
    }
  }
};
```

### レイアウト定数

```typescript
// theme/layout.ts
export const layout = {
  header: {
    height: 64,  // デスクトップ
    heightMobile: 56  // モバイル
  },
  sidebar: {
    width: 280,  // 開いた状態
    widthCollapsed: 60  // 閉じた状態
  },
  editor: {
    heightDesktop: 'calc(100vh - 64px - 48px)',  // ヘッダー - ツールバー
    heightTablet: 400,  // 固定高さ
    heightMobile: 300   // 固定高さ
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48
  }
};
```

---

## 🎨 カラーパレット

### プライマリカラー（Primary）

**役割**: メインアクション、ブランドアイデンティティ

```css
--color-primary-900: #0A1929;  /* ヘッダー背景 */
--color-primary-800: #132F4C;  /* ダークモード背景 */
--color-primary-700: #1E4976;  /* アクティブ状態 */
--color-primary-600: #2D5F99;  /* ホバー状態 */
--color-primary-500: #3B82F6;  /* メインアクション */
--color-primary-400: #60A5FA;  /* ライト状態 */
--color-primary-300: #93C5FD;  /* 非アクティブ */
--color-primary-200: #BFDBFE;  /* 背景アクセント */
--color-primary-100: #DBEAFE;  /* 薄い背景 */
--color-primary-50:  #EFF6FF;  /* 最も薄い背景 */
```

### セカンダリカラー（Secondary）

**役割**: AI/モデル切り替え、アクセント

```css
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

### コード差分カラー

**役割**: Monaco Diff Editorでの変更表示

```css
--color-diff-added-bg: #DCFCE7;     /* 追加行背景 */
--color-diff-added-border: #22C55E;  /* 追加行ボーダー */
--color-diff-removed-bg: #FEE2E2;    /* 削除行背景 */
--color-diff-removed-border: #EF4444; /* 削除行ボーダー */
--color-diff-modified-bg: #FEF3C7;   /* 変更行背景 */
--color-diff-modified-border: #F59E0B; /* 変更行ボーダー */
```

---

## 📐 レイアウトシステム

### デスクトップレイアウト（768px以上）

#### フル画面モード
```
┌─────────────────────────────────────────────┐
│ Header (64px)                                │
├──────┬──────────────────────────────────────┤
│      │ [Copy][Toggle][Language▼]            │
│ Side │────────────────────────────────────  │
│ bar  │ Original Code │ Improved Code        │
│(280px)│ (50%)        │ (50%)                │
│      │               │                       │
│      │ Monaco Diff Editor                    │
│      │ (calc(100vh - 112px))                │
└──────┴──────────────────────────────────────┘
```

#### ハーフ&ハーフモード
```
┌─────────────────────────────────────────────┐
│ Header (64px)                                │
├──────┬──────────────┬──────────────────────┤
│      │ [Copy][Toggle][Lang▼] │              │
│ Side │────────────────────── │   Chat UI    │
│ bar  │  Monaco Editor        │   (50%)      │
│(280px)│  (50%)                │              │
│      │  Inline Diff View     │ Messages     │
│      │                       │ Input Area   │
└──────┴──────────────┴──────────────────────┘
```

### タブレット/モバイルレイアウト（768px未満）

```
┌─────────────────────────────────────────────┐
│ Header (56px)                                │
├─────────────────────────────────────────────┤
│ [☰] Menu Toggle                              │
├─────────────────────────────────────────────┤
│ Monaco Editor                                │
│ (Height: 400px tablet / 300px mobile)        │
│ Inline Diff View Only                        │
├─────────────────────────────────────────────┤
│                                              │
│ Chat Messages                                │
│ (Scrollable)                                 │
│                                              │
├─────────────────────────────────────────────┤
│ Input Area                                   │
│ [Review Perspective ▼] [Send]                │
└─────────────────────────────────────────────┘
```

---

## 🎯 コンポーネントデザイン

### Monaco Editor統合

#### エディタ設定
```typescript
const editorTheme = {
  base: 'vs',  // ライトテーマベース
  inherit: true,
  rules: [
    { token: 'comment', foreground: '64748B' },
    { token: 'keyword', foreground: '3B82F6' },
    { token: 'string', foreground: '22C55E' },
    { token: 'number', foreground: '8B5CF6' },
  ],
  colors: {
    'editor.background': '#FFFFFF',
    'editor.foreground': '#0F172A',
    'editor.lineHighlightBackground': '#F8FAFC',
    'editor.selectionBackground': '#BFDBFE',
    'editorCursor.foreground': '#3B82F6',
    'editorLineNumber.foreground': '#94A3B8',
    // Diff Editor特有
    'diffEditor.insertedTextBackground': '#DCFCE733',
    'diffEditor.removedTextBackground': '#FEE2E233',
  }
};
```

### サイドバー

```typescript
const sidebarStyle = {
  width: 280,  // 開いた状態
  backgroundColor: '#F8FAFC',
  borderRight: '1px solid #E2E8F0',
  transition: 'width 0.3s ease',
  '&.collapsed': {
    width: 60
  },
  // ボタンスタイル
  '.sidebar-button': {
    height: 48,
    padding: '12px 16px',
    borderBottom: '1px solid #E2E8F0',
    '&:hover': {
      backgroundColor: '#F1F5F9'
    }
  }
};
```

### レビュー観点セレクター

```typescript
const perspectiveSelector = {
  minWidth: 200,
  '.MuiSelect-select': {
    padding: '8px 12px',
    fontSize: 14,
  },
  // カスタム観点の表示
  '.custom-perspective': {
    fontStyle: 'italic',
    color: '#8B5CF6'  // セカンダリカラーで区別
  }
};
```

### チャットカード

```typescript
const chatMessageStyle = {
  padding: 16,
  marginBottom: 12,
  borderRadius: 8,
  backgroundColor: '#FFFFFF',
  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  // ユーザーメッセージ
  '&.user': {
    backgroundColor: '#F8FAFC',
    marginLeft: 40,
  },
  // AIメッセージ
  '&.assistant': {
    backgroundColor: '#FFFFFF',
    marginRight: 40,
  },
  // 「この時点に戻る」ボタン
  '.restore-button': {
    marginTop: 8,
    fontSize: 12,
    color: '#3B82F6',
    '&:hover': {
      textDecoration: 'underline'
    }
  }
};
```

---

## 📱 レスポンシブデザイン詳細

### ブレークポイント別の調整

| 要素 | デスクトップ (≥768px) | タブレット (480-767px) | モバイル (<480px) |
|-----|----------------------|---------------------|-----------------|
| **ヘッダー高さ** | 64px | 56px | 56px |
| **サイドバー** | 280px（開）/ 60px（閉） | オーバーレイ | オーバーレイ |
| **エディタ高さ** | calc(100vh - 112px) | 400px | 300px |
| **フォントサイズ（本文）** | 16px | 14px | 14px |
| **フォントサイズ（コード）** | 14px | 13px | 12px |
| **パディング** | 24px | 16px | 12px |
| **ボタンサイズ** | 40px | 36px | 32px |

### タッチデバイス対応

```css
@media (hover: none) and (pointer: coarse) {
  /* タッチターゲットの最小サイズ確保 */
  button, a, .clickable {
    min-height: 44px;
    min-width: 44px;
  }

  /* スクロールの慣性を有効化 */
  .scrollable {
    -webkit-overflow-scrolling: touch;
  }
}
```

---

## ♿ アクセシビリティ

### WCAG 2.1 AA準拠

- **コントラスト比**: 通常テキスト 4.5:1以上、大きいテキスト 3:1以上
- **キーボード操作**: 全機能をキーボードで操作可能
- **フォーカス表示**: 明確なフォーカスインジケーター
- **スクリーンリーダー**: ARIA属性の適切な使用
- **エラー表示**: 色だけに依存しない情報伝達

---

## 🎨 MUI実装ガイド

### グローバルテーマの適用

```typescript
// theme/index.ts
import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  breakpoints: {
    values: {
      xs: 0,
      sm: 480,
      md: 768,
      lg: 1024,
      xl: 1280,
    },
  },
  palette: {
    primary: {
      main: '#3B82F6',
      dark: '#2D5F99',
      light: '#60A5FA',
    },
    secondary: {
      main: '#8B5CF6',
      dark: '#6D28D9',
      light: '#A78BFA',
    },
  },
  typography: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    h1: {
      fontSize: '2.25rem',
      '@media (max-width:768px)': {
        fontSize: '1.875rem',
      },
      '@media (max-width:480px)': {
        fontSize: '1.5rem',
      },
    },
    body1: {
      fontSize: '1rem',
      '@media (max-width:480px)': {
        fontSize: '0.875rem',
      },
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 500,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
        },
      },
    },
  },
});
```

---