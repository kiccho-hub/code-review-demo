import type { Metadata } from 'next';
import { SessionProvider } from 'next-auth/react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Code Review Demo - AIコードレビューアプリケーション',
  description:
    'オンデバイスLLMとクラウドLLMを使い分ける、あらゆるシーンに対応できるコードレビューツール',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
