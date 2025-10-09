# 実装ガイド

## 📋 目次

- [概要](#概要)
- [開発原則](#開発原則)
- [モノレポディレクトリ構成](#モノレポディレクトリ構成)
- [フロントエンド開発](#フロントエンド開発)
- [バックエンド開発](#バックエンド開発)
- [データベース開発](#データベース開発)
- [インフラストラクチャ](#インフラストラクチャ)
- [認証・セキュリティ実装](#認証セキュリティ実装)
- [開発環境セットアップ](#開発環境セットアップ)
- [テスト戦略](#テスト戦略)
- [デプロイ戦略](#デプロイ戦略)

---

## 🎯 概要

このドキュメントは、AIコードレビューアプリケーションのMVP実装における技術的な指針を提供します。**シンプルで保守しやすい実装**を最優先とし、過度な最適化や複雑な設計を避けます。

### 実装の優先順位

1. **動作すること** - まず正しく動作する実装を優先
2. **読みやすさ** - チームメンバーが理解しやすいコード
3. **保守性** - 将来の変更が容易な構造
4. **性能** - 必要十分な性能（MVPでは過度な最適化は不要）

---

## 🏗 開発原則

### MVP開発の鉄則

```
✅ やること:
- シンプルで直感的な実装
- 既存の仕様書に忠実な実装
- 適切な日本語コメント
- エラーハンドリングの徹底
- 基本的なセキュリティ対策

❌ やらないこと:
- 過度な抽象化
- 時期尚早な最適化
- 複雑なデザインパターンの導入
- 仕様書にない機能の追加
- 過度なコメント
```

### コーディング規約

#### 共通規約

- **命名規則**: 意味のある変数名・関数名を使用
- **コメント**: 複雑なロジックには日本語コメントを記載
- **定数**: マジックナンバーは定数として定義
- **エラー処理**: 全ての外部通信・I/O操作でエラー処理

#### TypeScript/JavaScript

```typescript
// ✅ 良い例
const MAX_CODE_LENGTH = 10000; // 最大コード文字数

// APIレスポンスの型定義
interface ReviewResponse {
  reviewText: string;
  modelName: string;
  tokensUsed: number;
}

// 分かりやすい関数名と処理
async function executeCodeReview(code: string): Promise<ReviewResponse> {
  // 入力検証
  if (!code || code.length > MAX_CODE_LENGTH) {
    throw new Error('コードが無効です');
  }

  // レビュー実行処理
  // ...
}

// ❌ 悪い例
const m = 10000; // 意味不明な変数名
async function r(c) { // 型定義なし、不明瞭な名前
  // ...
}
```

#### Python

```python
# ✅ 良い例
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field

class CodeReviewRequest(BaseModel):
    """コードレビューリクエストのスキーマ"""
    code: str = Field(..., min_length=1, max_length=10000)
    model_name: str = Field(default="tinyswallow")
    style: str = Field(default="review")

    class Config:
        # JSONスキーマ用の例を追加
        json_schema_extra = {
            "example": {
                "code": "def hello(): print('Hello')",
                "model_name": "tinyswallow",
                "style": "review"
            }
        }

# ❌ 悪い例
def review(c):  # 型ヒントなし、説明なし
    return c  # エラー処理なし
```

---

## 📁 モノレポディレクトリ構成

### ルートディレクトリ構成

```
code-review-demo/
├── apps/                     # アプリケーション
│   ├── frontend/            # Next.js フロントエンド
│   └── backend/             # FastAPI バックエンド
├── packages/                # 共有パッケージ
│   ├── types/              # 共通型定義
│   └── config/             # 共通設定
├── infrastructure/         # インフラ設定
│   ├── terraform/          # Terraform設定
│   └── docker/             # Docker設定
├── docs/                   # ドキュメント
├── scripts/                # ビルド・デプロイスクリプト
├── .github/                # GitHub Actions
├── docker-compose.yml      # ローカル開発環境
├── package.json           # ルートpackage.json（ワークスペース設定）
├── pnpm-workspace.yaml    # pnpmワークスペース設定
├── .env.example           # 環境変数テンプレート
└── README.md
```

### フロントエンド構成（apps/frontend/）

```
apps/frontend/
├── app/                    # Next.js App Router
│   ├── (auth)/            # 認証関連ページグループ
│   │   ├── login/
│   │   └── logout/
│   ├── api/               # API Routes
│   │   ├── auth/
│   │   └── review/
│   ├── layout.tsx         # ルートレイアウト
│   └── page.tsx           # ホームページ
├── components/
│   ├── ui/                # 基本UIコンポーネント
│   │   ├── Button/
│   │   ├── Card/
│   │   └── Modal/
│   ├── features/          # 機能別コンポーネント
│   │   ├── CodeEditor/
│   │   ├── ReviewResult/
│   │   └── ModelSelector/
│   └── layouts/           # レイアウトコンポーネント
│       ├── Header/
│       └── Sidebar/
├── lib/                   # ユーティリティ
│   ├── auth/             # 認証関連
│   ├── api/              # APIクライアント
│   └── utils/            # 汎用ユーティリティ
├── hooks/                 # カスタムフック
│   ├── useAuth.ts
│   └── useCodeReview.ts
├── stores/               # 状態管理（必要に応じて）
│   └── authStore.ts
├── styles/               # グローバルスタイル・テーマ
│   ├── globals.css      # グローバルCSS
│   ├── theme/           # MUIテーマ設定
│   │   ├── index.ts     # テーマエクスポート
│   │   ├── palette.ts   # カラーパレット定義
│   │   ├── typography.ts # タイポグラフィ設定
│   │   └── components/  # コンポーネント別スタイル
│   │       ├── button.ts
│   │       ├── card.ts
│   │       └── input.ts
│   └── styled/          # Styled Componentsユーティリティ
│       ├── mixins.ts    # 再利用可能なスタイル
│       └── breakpoints.ts # レスポンシブブレークポイント
├── types/                # 型定義
├── public/               # 静的ファイル
├── .env.local           # 環境変数
├── next.config.js       # Next.js設定
├── package.json
└── tsconfig.json
```

### バックエンド構成（apps/backend/）

```
apps/backend/
├── app/
│   ├── api/              # APIエンドポイント
│   │   ├── v1/
│   │   │   ├── auth/
│   │   │   │   ├── router.py
│   │   │   │   ├── schemas.py
│   │   │   │   └── dependencies.py
│   │   │   ├── reviews/
│   │   │   │   ├── router.py
│   │   │   │   ├── schemas.py
│   │   │   │   └── service.py
│   │   │   └── users/
│   │   └── deps.py       # 共通依存性
│   ├── core/             # コア機能
│   │   ├── config.py     # 設定管理
│   │   ├── security.py   # セキュリティ
│   │   └── database.py   # DB接続
│   ├── models/           # SQLAlchemyモデル
│   │   ├── user.py
│   │   ├── session.py
│   │   └── message.py
│   ├── services/         # ビジネスロジック
│   │   ├── openai_service.py
│   │   ├── kms_service.py
│   │   └── review_service.py
│   └── main.py          # アプリケーションエントリー
├── alembic/              # DBマイグレーション
│   ├── versions/
│   └── alembic.ini
├── tests/                # テスト
│   ├── conftest.py
│   └── api/
├── requirements.txt      # 依存パッケージ
├── .env                 # 環境変数
└── Dockerfile
```

---

## 🎨 フロントエンド開発

### Next.js 14 App Router実装

#### 基本設定（next.config.js）

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Turbopackを使用（開発速度向上）
  experimental: {
    turbo: {},
  },

  // 環境変数の型安全性
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },

  // 画像最適化
  images: {
    domains: ['lh3.googleusercontent.com'], // Google OAuth画像
  },
}

module.exports = nextConfig
```

#### Server Componentsの活用

```typescript
// app/page.tsx - Server Component（デフォルト）
import { Suspense } from 'react';
import CodeReviewClient from '@/components/features/CodeReviewClient';

export default async function HomePage() {
  // サーバーサイドでの初期データ取得（必要に応じて）

  return (
    <main className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-8">
        AI Code Reviewer
      </h1>

      <Suspense fallback={<div>読み込み中...</div>}>
        {/* Client Componentをラップ */}
        <CodeReviewClient />
      </Suspense>
    </main>
  );
}
```

#### Client Components

```typescript
// components/features/CodeReviewClient.tsx
'use client'; // Client Component宣言

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '@/hooks/useAuth';

// Monaco Editorは動的インポート（SSR無効化）
const CodeEditor = dynamic(
  () => import('@/components/features/CodeEditor'),
  {
    ssr: false,
    loading: () => <div>エディター読み込み中...</div>
  }
);

export default function CodeReviewClient() {
  const [code, setCode] = useState('');
  const [isReviewing, setIsReviewing] = useState(false);
  const { user } = useAuth();

  // 最大文字数の判定
  const maxLength = user ? 50000 : 10000;

  const handleReview = async () => {
    // 入力検証
    if (!code || code.length > maxLength) {
      // 検証エラーは軽量な通知で表示
      showNotification({
        type: 'warning',
        message: `コードは${maxLength}文字以内で入力してください`,
      });
      return;
    }

    setIsReviewing(true);
    try {
      // レビュー実行処理
      const response = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'レビューの実行に失敗しました');
      }

      const result = await response.json();
      // 結果表示処理
    } catch (error) {
      console.error('レビューエラー:', error);
      showNotification({
        type: 'error',
        message: error.message || 'レビューの実行に失敗しました',
      });
    } finally {
      setIsReviewing(false);
    }
  };

  return (
    <div className="space-y-4">
      <CodeEditor
        value={code}
        onChange={setCode}
        maxLength={maxLength}
      />

      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-600">
          {code.length} / {maxLength} 文字
        </span>

        <button
          onClick={handleReview}
          disabled={isReviewing || !code}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg
                     disabled:bg-gray-400 disabled:cursor-not-allowed
                     hover:bg-blue-700 transition-colors"
        >
          {isReviewing ? 'レビュー中...' : 'レビュー実行'}
        </button>
      </div>
    </div>
  );
}
```

### Material-UI v5 + Styled Components実装

#### テーマ設定ディレクトリ構成

```typescript
// styles/theme/index.ts - メインテーマエクスポート
import { createTheme, ThemeOptions } from '@mui/material/styles';
import { palette } from './palette';
import { typography } from './typography';
import { components } from './components';

const themeOptions: ThemeOptions = {
  palette,
  typography,
  components,
  shape: {
    borderRadius: 8,
  },
  spacing: 8,
};

export const theme = createTheme(themeOptions);
```

```typescript
// styles/theme/palette.ts - カラーパレット定義
import { PaletteOptions } from '@mui/material/styles';

export const palette: PaletteOptions = {
  primary: {
    main: '#1976d2',
    light: '#42a5f5',
    dark: '#1565c0',
    contrastText: '#ffffff',
  },
  secondary: {
    main: '#dc004e',
    light: '#ff5983',
    dark: '#9a0036',
    contrastText: '#ffffff',
  },
  error: {
    main: '#f44336',
    light: '#ff7961',
    dark: '#ba000d',
  },
  warning: {
    main: '#ff9800',
    light: '#ffb74d',
    dark: '#f57c00',
  },
  info: {
    main: '#2196f3',
    light: '#64b5f6',
    dark: '#1976d2',
  },
  success: {
    main: '#4caf50',
    light: '#81c784',
    dark: '#388e3c',
  },
  background: {
    default: '#f5f5f5',
    paper: '#ffffff',
  },
  text: {
    primary: 'rgba(0, 0, 0, 0.87)',
    secondary: 'rgba(0, 0, 0, 0.6)',
    disabled: 'rgba(0, 0, 0, 0.38)',
  },
  divider: 'rgba(0, 0, 0, 0.12)',
};
```

```typescript
// styles/theme/typography.ts - タイポグラフィ設定
import { TypographyOptions } from '@mui/material/styles/createTypography';

export const typography: TypographyOptions = {
  fontFamily: [
    '-apple-system',
    'BlinkMacSystemFont',
    '"Segoe UI"',
    'Roboto',
    '"Helvetica Neue"',
    'Arial',
    'sans-serif',
    '"Apple Color Emoji"',
    '"Segoe UI Emoji"',
    '"Segoe UI Symbol"',
  ].join(','),
  h1: {
    fontSize: '2.5rem',
    fontWeight: 600,
    lineHeight: 1.2,
  },
  h2: {
    fontSize: '2rem',
    fontWeight: 600,
    lineHeight: 1.3,
  },
  h3: {
    fontSize: '1.75rem',
    fontWeight: 600,
    lineHeight: 1.4,
  },
  h4: {
    fontSize: '1.5rem',
    fontWeight: 500,
    lineHeight: 1.4,
  },
  h5: {
    fontSize: '1.25rem',
    fontWeight: 500,
    lineHeight: 1.5,
  },
  h6: {
    fontSize: '1rem',
    fontWeight: 500,
    lineHeight: 1.6,
  },
  body1: {
    fontSize: '1rem',
    lineHeight: 1.5,
  },
  body2: {
    fontSize: '0.875rem',
    lineHeight: 1.43,
  },
  button: {
    textTransform: 'none',
    fontWeight: 500,
  },
  caption: {
    fontSize: '0.75rem',
    lineHeight: 1.66,
  },
};
```

```typescript
// styles/theme/components/index.ts - コンポーネントスタイル統合
import { Components } from '@mui/material/styles';
import { buttonStyles } from './button';
import { cardStyles } from './card';
import { inputStyles } from './input';

export const components: Components = {
  ...buttonStyles,
  ...cardStyles,
  ...inputStyles,
};
```

```typescript
// styles/theme/components/button.ts - ボタンスタイル定義
import { Components } from '@mui/material/styles';

export const buttonStyles: Components = {
  MuiButton: {
    styleOverrides: {
      root: {
        textTransform: 'none',
        borderRadius: 8,
        padding: '8px 24px',
        fontWeight: 600,
        boxShadow: 'none',
        '&:hover': {
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        },
      },
      containedPrimary: {
        background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
        '&:hover': {
          background: 'linear-gradient(45deg, #1565c0 30%, #1976d2 90%)',
        },
      },
      sizeLarge: {
        padding: '12px 32px',
        fontSize: '1.1rem',
      },
      sizeSmall: {
        padding: '6px 16px',
        fontSize: '0.875rem',
      },
    },
  },
  MuiIconButton: {
    styleOverrides: {
      root: {
        borderRadius: 8,
      },
    },
  },
};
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

#### エラー種別と表示方法の対応表

| エラー種別 | 表示方法 | 実装例 | ユーザー体験への影響 |
|-----------|---------|--------|-------------------|
| **入力検証エラー** | インラインエラーメッセージ | フォーム下部に赤文字表示 | 低：即座に修正可能 |
| **ネットワークエラー** | トースト通知 | 画面右上に3秒表示 | 中：操作の再試行が必要 |
| **認証エラー** | モーダルダイアログ | 再ログイン促進 | 高：作業の中断 |
| **権限エラー** | 専用エラーページ | 403ページへリダイレクト | 高：機能アクセス不可 |
| **サーバーエラー** | エラーバウンダリ | フォールバックUI表示 | 高：ページ再読み込み必要 |
| **レート制限** | プログレスバー付き通知 | 残り時間表示 | 中：待機が必要 |
| **APIキーエラー** | アクションボタン付き通知 | 設定画面への誘導 | 中：設定変更が必要 |

#### 実装例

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

## 🔧 バックエンド開発

### FastAPI基本設定

```python
# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from contextlib import asynccontextmanager
import logging

from app.core.config import settings
from app.api.v1.api import api_router
from app.core.database import engine, Base

# ロギング設定
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """アプリケーションのライフサイクル管理"""
    # 起動時
    logger.info("Starting up...")
    # DBテーブル作成（開発環境のみ）
    if settings.ENVIRONMENT == "development":
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    yield
    # 終了時
    logger.info("Shutting down...")

# FastAPIインスタンス作成
app = FastAPI(
    title="AI Code Reviewer API",
    version="1.0.0",
    description="コードレビューAPIサービス",
    lifespan=lifespan,
    docs_url="/api/docs" if settings.ENVIRONMENT == "development" else None,
    redoc_url="/api/redoc" if settings.ENVIRONMENT == "development" else None,
)

# ミドルウェア設定
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# セキュリティ: 信頼できるホストのみ許可
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=settings.ALLOWED_HOSTS,
)

# APIルーター登録
app.include_router(api_router, prefix="/api/v1")

# ヘルスチェック
@app.get("/health")
async def health_check():
    """ヘルスチェックエンドポイント"""
    return {"status": "healthy"}
```

### Pydantic設定管理

```python
# app/core/config.py
from pydantic_settings import BaseSettings
from pydantic import field_validator, PostgresDsn
from typing import List, Optional, Any
import secrets

class Settings(BaseSettings):
    """アプリケーション設定"""

    # 基本設定
    PROJECT_NAME: str = "AI Code Reviewer"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"  # development, staging, production

    # セキュリティ
    SECRET_KEY: str = secrets.token_urlsafe(32)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60  # 1時間
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 1週間

    # データベース
    POSTGRES_USER: str
    POSTGRES_PASSWORD: str
    POSTGRES_HOST: str
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str
    DATABASE_URL: Optional[PostgresDsn] = None

    @field_validator("DATABASE_URL", mode="before")
    def assemble_db_connection(cls, v: Optional[str], values: dict[str, Any]) -> Any:
        if isinstance(v, str):
            return v
        return PostgresDsn.build(
            scheme="postgresql+asyncpg",
            username=values.data.get("POSTGRES_USER"),
            password=values.data.get("POSTGRES_PASSWORD"),
            host=values.data.get("POSTGRES_HOST"),
            port=values.data.get("POSTGRES_PORT"),
            path=f"{values.data.get('POSTGRES_DB') or ''}",
        )

    # CORS設定
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "https://localhost:3000",
    ]

    ALLOWED_HOSTS: List[str] = ["localhost", "127.0.0.1"]

    # Google Cloud設定
    GCP_PROJECT_ID: str
    GCP_LOCATION: str = "asia-northeast1"
    GCP_KMS_KEYRING: str = "api-keys"
    GCP_KMS_KEY: str = "openai-api-key"

    # OpenAI設定
    OPENAI_API_TIMEOUT: int = 30
    OPENAI_MAX_TOKENS: int = 2000

    # レート制限
    RATE_LIMIT_PER_MINUTE: int = 10

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
```

### SQLAlchemy 2.0 + AsyncIO

```python
# app/core/database.py
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import declarative_base
from typing import AsyncGenerator

from app.core.config import settings

# 非同期エンジン作成
engine = create_async_engine(
    str(settings.DATABASE_URL),
    echo=settings.ENVIRONMENT == "development",  # 開発環境でSQLログ出力
    pool_pre_ping=True,  # 接続の健全性チェック
    pool_size=10,  # 接続プール最大サイズ
    max_overflow=20,  # オーバーフロー時の追加接続数
)

# セッションファクトリー
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

# ベースクラス
Base = declarative_base()

# 依存性注入用
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """データベースセッション取得"""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
```

### モデル定義

```python
# app/models/user.py
from sqlalchemy import Column, String, DateTime, Boolean, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
import uuid

from app.core.database import Base

class User(Base):
    """ユーザーモデル"""
    __tablename__ = "users"

    # 主キー
    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True
    )

    # ユーザー情報
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=True)
    image = Column(Text, nullable=True)

    # APIキー（暗号化済み）
    openai_api_key_encrypted = Column(Text, nullable=True)

    # タイムスタンプ
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    # ソフトデリートフラグ
    is_deleted = Column(Boolean, default=False, nullable=False)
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

    - ゲスト: TinySwallowのみ、最大10,000文字
    - ログイン: TinySwallow/GPT-4o選択可、最大50,000文字
    """

    # 文字数制限チェック
    max_length = 50000 if current_user else 10000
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
    await page.goto('/');

    // ログインボタンクリック
    await page.click('button:has-text("ログイン")');

    // Google OAuth画面（モック）
    await page.waitForURL(/accounts.google.com/);

    // 認証後のリダイレクト
    await page.waitForURL('/');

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

env:
  GCP_PROJECT_ID: ${{ secrets.GCP_PROJECT_ID }}
  GCP_REGION: asia-northeast1

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'

      - name: Run Backend Tests
        run: |
          cd apps/backend
          pip install -r requirements-test.txt
          pytest --cov=app --cov-fail-under=80

      - name: Run E2E Smoke Tests
        run: |
          cd apps/frontend
          pnpm install
          pnpm test:e2e:smoke

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
      - uses: actions/checkout@v3

      - name: Auth to GCP
        uses: google-github-actions/auth@v1
        with:
          credentials_json: ${{ secrets.GCP_SA_KEY }}

      - name: Setup Cloud SDK
        uses: google-github-actions/setup-gcloud@v1

      - name: Build and Push Backend
        run: |
          cd apps/backend
          gcloud builds submit --tag gcr.io/$GCP_PROJECT_ID/backend:$GITHUB_SHA

      - name: Build and Push Frontend
        run: |
          cd apps/frontend
          gcloud builds submit --tag gcr.io/$GCP_PROJECT_ID/frontend:$GITHUB_SHA

      - name: Deploy Backend
        run: |
          gcloud run deploy backend \
            --image gcr.io/$GCP_PROJECT_ID/backend:$GITHUB_SHA \
            --region $GCP_REGION \
            --platform managed

      - name: Deploy Frontend
        run: |
          gcloud run deploy frontend \
            --image gcr.io/$GCP_PROJECT_ID/frontend:$GITHUB_SHA \
            --region $GCP_REGION \
            --platform managed
```

---

## 📝 まとめ

この実装ガイドは、MVPとして必要最小限の機能を確実に実装するための指針です。

### 重要ポイント

1. **シンプルさを優先** - 複雑な実装は避ける
2. **仕様書に忠実** - 勝手な機能追加はしない
3. **セキュリティ重視** - APIキー暗号化、JWT認証は確実に
4. **段階的実装** - まず動くものを作り、その後改善
5. **テスト重視** - バックエンドUnit 80%以上、Smoke E2E必須

### 次のステップ

1. 開発環境のセットアップ
2. タスクの細分化（tasks/current.md）
3. 各モジュールの順次実装
4. テスト作成と実行
5. デプロイとモニタリング

このガイドを基に、着実にMVPを完成させましょう。