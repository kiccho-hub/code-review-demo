import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Webpack設定: @vscode/vscode-languagedetectionのNode.js依存関係を無視
  // Monaco Editorのworkerファイルをローカルバンドル（オフライン対応）
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };

      // Monaco Editorのworkerファイルをバンドル
      config.module.rules.push({
        test: /\.ttf$/,
        type: 'asset/resource',
      });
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
              "style-src 'self' 'unsafe-inline'", // Material-UI + Monaco Editor（ローカルバンドル）
              "img-src 'self' blob: data: https:",
              "font-src 'self' data:",
              "connect-src 'self' http://localhost:8000 https://huggingface.co https://*.huggingface.co https://*.hf.co https://mlc.ai https://*.mlc.ai https://raw.githubusercontent.com", // バックエンドAPI + TinySwallowモデルダウンロード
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
};

export default nextConfig;
