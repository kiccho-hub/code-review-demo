import type { Metadata } from 'next';
import ServiceWorkerRegistration from '@/components/ServiceWorkerRegistration';
import { Providers } from './providers';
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
        <ServiceWorkerRegistration />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
