# ===========================
# Multi-stage Dockerfile for Next.js 15
# Optimized for production with standalone output
# ===========================

# ===== Dependencies Stage =====
FROM node:18-alpine AS deps
# Alpine Linuxのライブラリ互換性を確保
RUN apk add --no-cache libc6-compat
WORKDIR /app

# package.jsonとpackage-lock.jsonだけを先にコピー（キャッシュ最適化）
COPY package.json package-lock.json* ./

# 依存関係のインストール
# npm ciは本番用に最適化されたインストールコマンド
RUN npm ci

# ===== Builder Stage =====
FROM node:18-alpine AS builder
WORKDIR /app

# 依存関係を前のステージからコピー
COPY --from=deps /app/node_modules ./node_modules

# アプリケーションのソースコードをコピー
COPY . .

# Next.js用の環境変数設定
# テレメトリを無効化（プライバシー保護）
ENV NEXT_TELEMETRY_DISABLED=1

# Node.jsのメモリ制限を増やす（Monaco Editorなど大きなライブラリ対応）
ENV NODE_OPTIONS="--max-old-space-size=4096"

# ビルド時に埋め込む環境変数（NEXT_PUBLIC_ プレフィックス）
# Cloud Buildからビルド引数として渡される値を使用
ARG NEXT_PUBLIC_NODE_ENV=production
ENV NEXT_PUBLIC_NODE_ENV=${NEXT_PUBLIC_NODE_ENV}

# Next.jsをビルド
# standaloneモードで最小限のファイルセットを生成
RUN npm run build

# ===== Runner Stage =====
FROM node:18-alpine AS runner
WORKDIR /app

# 本番環境設定
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# セキュリティのため非rootユーザーを作成
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# publicフォルダをコピー（静的ファイル）
COPY --from=builder /app/public ./public

# Standaloneサーバーとその依存関係をコピー
# .next/standaloneには最小限のnode_modulesとserver.jsが含まれる
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# 非rootユーザーに切り替え
USER nextjs

# ポート設定
EXPOSE 3000

# Next.jsサーバーの設定
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Next.jsサーバーを起動
# standaloneモードではserver.jsを直接実行
CMD ["node", "server.js"]