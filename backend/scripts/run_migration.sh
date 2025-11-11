#!/bin/bash

echo "========================================="
echo "📊 Database Migration Script"
echo "========================================="

# Cloud SQL Proxy経由でマイグレーション実行
# このスクリプトはローカルから実行される

# 環境変数確認（DB_PASSWORDは外部から渡される）
if [ -z "$DB_PASSWORD" ]; then
    echo "❌ Error: DB_PASSWORD environment variable is not set"
    echo "Please run: export DB_PASSWORD='your-password'"
    exit 1
fi

# 環境変数設定
export DB_USER="${DB_USER:-codereviewer}"
export DB_HOST="${DB_HOST:-127.0.0.1}"
export DB_PORT="${DB_PORT:-5433}"
export DB_NAME="${DB_NAME:-codereviewer_db}"
export DATABASE_URL="postgresql+asyncpg://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"

# Cloud SQL Proxy起動確認
if ! nc -z 127.0.0.1 5433; then
    echo "❌ Cloud SQL Proxy is not running on port 5433"
    echo "Please run: /tmp/cloud-sql-proxy sacred-sol-475115-e2:asia-northeast1:codereviewer-db --port 5433 --gcloud-auth"
    exit 1
fi

echo "✅ Cloud SQL Proxy connection verified"

# 仮想環境をアクティベート
cd /Users/yuki-mac/claude-code/code-review-demo/backend
source venv/bin/activate

# 現在のマイグレーション状態を確認
echo ""
echo "Checking current migration status..."
CURRENT_REVISION=$(alembic current 2>&1 | grep -oE '[a-f0-9]{12}' | head -1)

if [ $? -eq 0 ] && [ ! -z "$CURRENT_REVISION" ]; then
    echo "Current revision: $CURRENT_REVISION"

    # 最新のリビジョンを確認
    LATEST_REVISION=$(alembic heads 2>&1 | grep -oE '[a-f0-9]{12}' | head -1)

    if [ "$CURRENT_REVISION" = "$LATEST_REVISION" ]; then
        echo "✅ Database is already up to date!"
        exit 0
    fi
fi

# マイグレーション実行
echo ""
echo "Running migrations..."
alembic upgrade head

if [ $? -eq 0 ]; then
    echo "✅ Migrations completed successfully!"

    # 実行後の状態を確認
    echo ""
    echo "Final migration state:"
    alembic current
else
    echo "❌ Migration failed!"
    exit 1
fi
