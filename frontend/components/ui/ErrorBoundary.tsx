/**
 * エラーバウンダリコンポーネント
 *
 * Reactコンポーネントツリーで発生したエラーをキャッチして、
 * ユーザーフレンドリーなエラー画面を表示します。
 *
 * 使用例:
 * ```typescript
 * <ErrorBoundary>
 *   <App />
 * </ErrorBoundary>
 * ```
 */

'use client';

import { Alert, Button, Container, styled, Typography } from '@mui/material';
import React, { Component, type ReactNode } from 'react';

/**
 * ErrorBoundaryの状態
 */
interface ErrorBoundaryState {
  /** エラーが発生したか */
  hasError: boolean;

  /** エラーオブジェクト */
  error: Error | null;
}

/**
 * ErrorBoundaryのプロパティ
 */
interface ErrorBoundaryProps {
  /** 子コンポーネント */
  children: ReactNode;

  /** カスタムフォールバックUI（オプション） */
  fallback?: ReactNode;
}

/**
 * エラーバウンダリコンポーネント
 *
 * 子コンポーネントで発生したエラーをキャッチして、
 * エラー画面を表示します。
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  /**
   * エラー発生時に状態を更新
   *
   * @param error - エラーオブジェクト
   * @returns 更新後の状態
   */
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  /**
   * エラーをログに記録
   *
   * @param error - エラーオブジェクト
   * @param errorInfo - エラー情報（コンポーネントスタック）
   */
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);

    // エラーログを送信（本番環境のみ）
    if (process.env.NODE_ENV === 'production') {
      // TODO: Sentryなどのエラートラッキングサービスへ送信
      // Sentry.captureException(error, { extra: errorInfo });
    }
  }

  /**
   * エラー状態をリセット
   */
  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      // カスタムフォールバックUIがあれば表示
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // デフォルトのエラー画面を表示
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

            {/* 開発環境のみエラースタックを表示 */}
            {process.env.NODE_ENV === 'development' && (
              <ErrorStack>{this.state.error?.stack}</ErrorStack>
            )}
          </Alert>

          <Button
            variant="contained"
            onClick={() => window.location.reload()}
            fullWidth
            sx={{ mb: 1 }}
          >
            ページを再読み込み
          </Button>

          {/* 開発環境のみリセットボタンを表示 */}
          {process.env.NODE_ENV === 'development' && (
            <Button variant="outlined" onClick={this.handleReset} fullWidth>
              エラーをリセット
            </Button>
          )}
        </Container>
      );
    }

    // エラーがなければ子コンポーネントを表示
    return this.props.children;
  }
}

const ErrorStack = styled('pre')(({ theme }) => ({
  marginTop: theme.spacing(2),
  padding: theme.spacing(1),
  backgroundColor: theme.palette.grey[100],
  borderRadius: theme.shape.borderRadius,
  overflow: 'auto',
  maxHeight: 300,
  ...theme.typography.caption, // theme.typographyを使用（12px）
  fontFamily: 'monospace',
  margin: 0,
}));
