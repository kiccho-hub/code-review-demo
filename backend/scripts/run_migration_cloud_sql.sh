#!/bin/bash
set -e

echo "=========================================="
echo "Cloud SQL Migration Script"
echo "=========================================="

# 環境変数の確認
if [ -z "$DB_PASSWORD" ]; then
    echo "❌ Error: DB_PASSWORD environment variable is not set"
    exit 1
fi

# 設定値
PROJECT_ID="sacred-sol-475115-e2"
REGION="asia-northeast1"
INSTANCE_NAME="codereviewer-db"
CONNECTION_NAME="${PROJECT_ID}:${REGION}:${INSTANCE_NAME}"
DB_USER="${DB_USER:-codereviewer}"
DB_NAME="${DB_NAME:-codereviewer_db}"
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-5433}"

echo "Configuration:"
echo "  Project ID: $PROJECT_ID"
echo "  Region: $REGION"
echo "  Instance: $INSTANCE_NAME"
echo "  Connection Name: $CONNECTION_NAME"
echo "  Database: $DB_NAME"
echo "  User: $DB_USER"
echo "  Proxy Port: $DB_PORT"
echo ""

# Cloud SQL Proxyが実行中かチェック
if lsof -Pi :$DB_PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "✅ Cloud SQL Proxy is already running on port $DB_PORT"
else
    echo "⚠️  Cloud SQL Proxy is not running on port $DB_PORT"
    echo "Starting Cloud SQL Proxy..."

    # Cloud SQL Proxyを起動
    if command -v cloud-sql-proxy &> /dev/null; then
        cloud-sql-proxy "$CONNECTION_NAME" --port "$DB_PORT" &
        PROXY_PID=$!
        echo "Cloud SQL Proxy started with PID: $PROXY_PID"
        sleep 3
    else
        echo "❌ Error: cloud-sql-proxy command not found"
        echo "Please install Cloud SQL Proxy:"
        echo "  curl -o cloud-sql-proxy https://dl.google.com/cloudsql/cloud_sql_proxy.darwin.amd64"
        echo "  chmod +x cloud-sql-proxy"
        echo "  sudo mv cloud-sql-proxy /usr/local/bin/"
        exit 1
    fi
fi

# マイグレーション実行
echo ""
echo "Running Alembic migrations..."
export DATABASE_URL="postgresql+asyncpg://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"

# マイグレーション実行
if alembic upgrade head; then
    echo ""
    echo "✅ Migration completed successfully!"
    echo ""

    # テーブル一覧を表示
    echo "Verifying tables in database..."
    PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "\dt" 2>/dev/null || echo "⚠️  psql not available, skipping table verification"
else
    echo ""
    echo "❌ Migration failed!"
    exit 1
fi

# Cloud SQL Proxyを停止（このスクリプトで起動した場合のみ）
if [ ! -z "$PROXY_PID" ]; then
    echo ""
    echo "Stopping Cloud SQL Proxy (PID: $PROXY_PID)..."
    kill $PROXY_PID 2>/dev/null || true
fi

echo ""
echo "=========================================="
echo "Migration script completed"
echo "=========================================="
