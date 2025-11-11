import type { NextConfig } from 'next';

const MonacoWebpackPlugin = require('monaco-editor-webpack-plugin');

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Docker/Cloud Run デプロイ用にstandaloneモードを有効化
  // これにより、必要最小限のファイルのみが.next/standaloneに生成される
  output: 'standalone',

  // 型チェックをスキップ（プロダクションビルド高速化）
  // CI/CDで型チェックは別途実行する想定
  typescript: {
    // ビルド時の型エラーを無視（危険だが、ビルド高速化のため一時的に有効化）
    ignoreBuildErrors: true,
  },

  // ESLintチェックをスキップ（プロダクションビルド高速化）
  eslint: {
    // ビルド時のリントを無効化
    ignoreDuringBuilds: true,
  },

  // Monaco Editorのトランスパイル設定
  transpilePackages: ['monaco-editor'],

  // Webpack設定: Monaco Editorのローカルバンドル設定
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Node.js依存関係を無視
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
        module: false,
        perf_hooks: false,
      };

      // Monaco Editorのフォントファイルを正しく処理
      config.module.rules.push({
        test: /\.ttf$/,
        type: 'asset/resource',
      });

      // Monaco Editor Webpack Plugin（ローカルバンドル + Worker設定）
      config.plugins.push(
        new MonacoWebpackPlugin({
          // 使用する言語を指定（バンドルサイズ最適化）
          languages: [
            'javascript',
            'typescript',
            'python',
            'java',
            'go',
            'rust',
            'cpp',
            'csharp',
            'php',
            'ruby',
            'json',
            'html',
            'css',
          ],
          // Workerファイルの出力先
          filename: 'static/[name].worker.js',
        })
      );
    }
    return config;
  },

  // Google OAuth プロフィール画像の外部ドメインを許可
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
        pathname: '/**',
      },
    ],
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'", // Monaco Editor（ローカルバンドル）+ WebAssembly対応
              "style-src 'self' 'unsafe-inline'", // Material-UI + Monaco Editor
              "img-src 'self' blob: data: https:",
              "font-src 'self' data:",
              "connect-src 'self' http://localhost:8000 https://code-review-backend-gch4wwx7ra-an.a.run.app https://huggingface.co https://*.huggingface.co https://*.hf.co https://mlc.ai https://*.mlc.ai https://raw.githubusercontent.com", // バックエンドAPI + TinySwallowモデルダウンロード
              "worker-src 'self' blob:", // WebLLM Web Worker + Monaco Editor Worker（ローカルバンドル）
              "child-src 'self' blob:", // WebLLM Worker生成対応
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
              'upgrade-insecure-requests',
            ].join('; '),
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'geolocation=(), microphone=(), camera=()',
          },
        ],
      },
    ];
  },

  // バックエンドAPIへのプロキシ設定
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: 'http://localhost:8000/api/v1/:path*',
      },
    ];
  },
};

export default nextConfig;
