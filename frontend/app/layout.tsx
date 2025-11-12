import type { Metadata, Viewport } from 'next';
import { getServerSession } from 'next-auth';
import ServiceWorkerRegistration from '@/components/ServiceWorkerRegistration';
import { authOptions } from '@/lib/auth';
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

// ビューポート設定（Next.js 14推奨形式、アクセシビリティ考慮）
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // サーバーサイドでセッションを取得してSessionProviderに渡す
  // これにより、クライアント側での不要なセッション取得を防ぎ、
  // ゲストユーザーの場合のエラーを回避する
  const session = await getServerSession(authOptions);

  return (
    <html lang="ja">
      <body>
        <ServiceWorkerRegistration />
        <Providers session={session}>{children}</Providers>
      </body>
    </html>
  );
}
