#!/bin/bash

echo "🚀 Deploying backend to Cloud Run..."

# 1. Cloud SQL Proxyを起動（まだ起動していない場合）
if ! nc -z 127.0.0.1 5433 2>/dev/null; then
    echo "📦 Starting Cloud SQL Proxy..."
    /tmp/cloud-sql-proxy sacred-sol-475115-e2:asia-northeast1:codereviewer-db --port 5433 --gcloud-auth &
    PROXY_PID=$!
    sleep 3
    echo "Cloud SQL Proxy started with PID: $PROXY_PID"
else
    echo "✅ Cloud SQL Proxy is already running"
fi

# 2. マイグレーションを実行
echo "🗄️ Running database migrations..."
cd /Users/yuki-mac/claude-code/code-review-demo/backend
./scripts/run_migration.sh
if [ $? -ne 0 ]; then
    echo "❌ Migration failed. Aborting deployment."
    exit 1
fi

# 3. Dockerイメージをビルド
echo "📦 Building Docker image..."
/Users/yuki-mac/google-cloud-sdk/bin/gcloud builds submit \
  --tag asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/code-review-backend:latest \
  --machine-type=e2-highcpu-8 \
  --timeout=20m

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

# 4. Cloud Runにデプロイ（マイグレーション実行フラグなし）
echo "🚀 Deploying to Cloud Run..."
/Users/yuki-mac/google-cloud-sdk/bin/gcloud run deploy code-review-backend \
  --image asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/code-review-backend:latest \
  --platform managed \
  --region asia-northeast1 \
  --allow-unauthenticated \
  --add-cloudsql-instances sacred-sol-475115-e2:asia-northeast1:codereviewer-db \
  --set-env-vars CLOUD_SQL_CONNECTION_NAME=sacred-sol-475115-e2:asia-northeast1:codereviewer-db \
  --set-env-vars DB_USER=codereviewer \
  --set-env-vars DB_HOST=/cloudsql/sacred-sol-475115-e2:asia-northeast1:codereviewer-db \
  --set-env-vars DB_PORT=5432 \
  --set-env-vars DB_NAME=codereviewer_db \
  --set-env-vars APP_NAME="Code Review Backend" \
  --set-env-vars CORS_ORIGINS=https://code-review-frontend-gch4wwx7ra-an.a.run.app \
  --set-env-vars ENVIRONMENT=production \
  --set-secrets DB_PASSWORD=db-password:latest \
  --set-secrets NEXTAUTH_SECRET=nextauth-secret:latest \
  --max-instances=10 \
  --min-instances=0 \
  --memory=512Mi \
  --cpu=1

if [ $? -eq 0 ]; then
    echo "✅ Deployment successful!"
    echo ""
    echo "Backend URL: https://code-review-backend-110956766371.asia-northeast1.run.app"
    echo ""
    echo "📝 Note: Database migrations were executed during deployment."
    echo "   The application will start quickly without running migrations on each cold start."
else
    echo "❌ Deployment failed"
    exit 1
fi
