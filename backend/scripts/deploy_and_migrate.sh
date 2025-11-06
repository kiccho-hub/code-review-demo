#!/bin/bash
set -e

echo "=========================================="
echo "Deploy Backend to Cloud Run & Run Migrations"
echo "=========================================="

# 設定値
PROJECT_ID="sacred-sol-475115-e2"
REGION="asia-northeast1"
REPOSITORY="code-review-demo"
SERVICE_NAME="code-review-backend"
IMAGE_NAME="asia-northeast1-docker.pkg.dev/${PROJECT_ID}/${REPOSITORY}/backend:latest"

# 環境変数の確認
if [ -z "$DB_PASSWORD" ]; then
    echo "❌ Error: DB_PASSWORD environment variable is not set"
    echo "Please set it: export DB_PASSWORD='your-password'"
    exit 1
fi

if [ -z "$NEXTAUTH_SECRET" ]; then
    echo "❌ Error: NEXTAUTH_SECRET environment variable is not set"
    echo "Please set it: export NEXTAUTH_SECRET='your-secret'"
    exit 1
fi

echo "Step 1: Building Docker image for linux/amd64..."
echo "Image: $IMAGE_NAME"
echo ""

cd /Users/yuki-mac/claude-code/code-review-demo/backend

# Dockerイメージをビルド（linux/amd64プラットフォーム指定）
docker build --platform linux/amd64 -t "$IMAGE_NAME" .

echo ""
echo "✅ Docker image built successfully"
echo ""

echo "Step 2: Pushing image to Artifact Registry..."
docker push "$IMAGE_NAME"

echo ""
echo "✅ Image pushed successfully"
echo ""

echo "Step 3: Deploying to Cloud Run..."
echo "Service: $SERVICE_NAME"
echo "Region: $REGION"
echo ""

# Cloud Runサービスをデプロイ（環境変数を明示的に設定）
gcloud run deploy "$SERVICE_NAME" \
  --image="$IMAGE_NAME" \
  --platform=managed \
  --region="$REGION" \
  --allow-unauthenticated \
  --add-cloudsql-instances="${PROJECT_ID}:${REGION}:codereviewer-db" \
  --set-env-vars="APP_NAME=Code Review Demo,\
DB_USER=codereviewer,\
DB_PASSWORD=${DB_PASSWORD},\
DB_NAME=codereviewer_db,\
DB_HOST=localhost,\
DB_PORT=5432,\
CLOUD_SQL_CONNECTION_NAME=${PROJECT_ID}:${REGION}:codereviewer-db,\
NEXTAUTH_SECRET=${NEXTAUTH_SECRET},\
CORS_ORIGINS=https://code-review-frontend-110956766371.asia-northeast1.run.app,\
ENVIRONMENT=production" \
  --memory=512Mi \
  --timeout=300 \
  --port=8080

echo ""
echo "✅ Cloud Run deployment completed"
echo ""

echo "Step 4: Checking Cloud Run logs for migration status..."
echo ""

# 最新のログを取得してマイグレーション結果を確認
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=$SERVICE_NAME" \
  --limit=50 \
  --format="value(textPayload)" \
  --project="$PROJECT_ID" | grep -E "migration|Migration|alembic|Alembic|✅|❌" || echo "No migration logs found yet. Logs may take a few moments to appear."

echo ""
echo "=========================================="
echo "Deployment completed!"
echo "=========================================="
echo ""
echo "Backend URL: https://${SERVICE_NAME}-110956766371.${REGION}.run.app"
echo ""
echo "To verify the database tables, run:"
echo "  ./scripts/verify_cloud_sql_tables.sh"
echo ""
