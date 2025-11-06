#!/bin/bash

echo "========================================="
echo "🚀 Starting FastAPI Application"
echo "========================================="

# 環境変数の確認（デバッグ用）
echo "Environment variables:"
echo "DB_HOST: ${DB_HOST}"
echo "DB_NAME: ${DB_NAME}"
echo "PORT: ${PORT:-8080}"

# Cloud SQL接続名がある場合はUnix Socket経由の接続であることを表示
if [ ! -z "$CLOUD_SQL_CONNECTION_NAME" ]; then
    echo "✅ Using Cloud SQL Unix Socket connection"
fi

# FastAPIサーバー起動（マイグレーションは実行しない）
echo ""
echo "========================================="
echo "🎯 Starting FastAPI server on port ${PORT:-8080}"
echo "========================================="

# Uvicornでアプリケーション起動（Cloud Runのデフォルトポート8080を使用）
exec uvicorn app.main:app \
    --host 0.0.0.0 \
    --port ${PORT:-8080} \
    --log-level info \
    --access-log
