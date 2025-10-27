import type { Metadata } from 'next';
import '@/lib/monaco-workers'; // Monaco Editor Worker設定（全ページより前に読み込む）
import { Providers } from './providers';
import { MonacoErrorHandler } from '@/components/shared/MonacoErrorHandler';
import './globals.css';

export const metadata: Metadata = {
  title: 'Code Review Demo - AIコードレビューアプリケーション',
  description:
    'オンデバイスLLMとクラウドLLMを使い分ける、あらゆるシーンに対応できるコードレビューツール',
  icons: {
    icon: '/icon',
    shortcut: '/icon',
    apple: '/icon',
  },
};

export function generateViewport() {
  return {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        <MonacoErrorHandler />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
