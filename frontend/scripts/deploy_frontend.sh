#!/bin/bash
set -e

echo "🚀 Deploying frontend to Cloud Run..."

PROJECT_ROOT="/Users/yuki-mac/claude-code/code-review-demo"
GCLOUD="/Users/yuki-mac/google-cloud-sdk/bin/gcloud"

cd "$PROJECT_ROOT/frontend"

# 1. Dockerイメージビルド
echo "📦 Building Docker image..."
$GCLOUD builds submit \
  --tag asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/code-review-frontend:latest \
  --machine-type=e2-highcpu-8 \
  --timeout=20m

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

# 2. Cloud Runデプロイ
echo "🚀 Deploying to Cloud Run..."
$GCLOUD run services replace service.yaml --region=asia-northeast1

if [ $? -eq 0 ]; then
    echo "✅ Frontend deployment successful!"
    echo "Frontend URL: https://code-review-frontend-110956766371.asia-northeast1.run.app"
else
    echo "❌ Deployment failed"
    exit 1
fi
