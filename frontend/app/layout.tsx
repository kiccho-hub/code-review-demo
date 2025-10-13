import type { Metadata } from 'next';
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
      <body>{children}</body>
    </html>
  );
}
