#!/bin/bash
set -e

echo "=========================================="
echo "Verify Cloud SQL Tables"
echo "=========================================="

# 環境変数の確認
if [ -z "$DB_PASSWORD" ]; then
    echo "❌ Error: DB_PASSWORD environment variable is not set"
    echo "Please set it: export DB_PASSWORD='your-password'"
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
echo "  Connection Name: $CONNECTION_NAME"
echo "  Database: $DB_NAME"
echo "  User: $DB_USER"
echo "  Proxy Port: $DB_PORT"
echo ""

# Cloud SQL Proxyが実行中かチェック
if ! lsof -Pi :$DB_PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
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
        echo "Please install Cloud SQL Proxy first."
        exit 1
    fi
fi

echo "Checking database connection..."
export PGPASSWORD="$DB_PASSWORD"

# psqlが利用可能かチェック
if ! command -v psql &> /dev/null; then
    echo "❌ Error: psql command not found"
    echo "Please install PostgreSQL client:"
    echo "  brew install postgresql@15"
    exit 1
fi

echo ""
echo "=== Database Tables ==="
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "\dt"

echo ""
echo "=== Alembic Version ==="
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT * FROM alembic_version;"

echo ""
echo "=== Users Table Count ==="
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT COUNT(*) as user_count FROM users;"

echo ""
echo "=== Chat Sessions Table Count ==="
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT COUNT(*) as session_count FROM chat_sessions;"

echo ""
echo "=== Messages Table Count ==="
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT COUNT(*) as message_count FROM messages;"

# Cloud SQL Proxyを停止（このスクリプトで起動した場合のみ）
if [ ! -z "$PROXY_PID" ]; then
    echo ""
    echo "Stopping Cloud SQL Proxy (PID: $PROXY_PID)..."
    kill $PROXY_PID 2>/dev/null || true
fi

echo ""
echo "=========================================="
echo "Verification completed"
echo "=========================================="
