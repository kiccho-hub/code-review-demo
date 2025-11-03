#!/bin/bash

echo "============================================"
echo "GCP設定確認スクリプト"
echo "============================================"
echo ""

# 1. 現在のプロジェクト設定
echo "=== 1. 現在のプロジェクト設定 ==="
gcloud config list
echo ""

# 2. プロジェクト詳細
echo "=== 2. プロジェクト詳細 ==="
gcloud projects describe sacred-sol-475115-e2
echo ""

# 3. 請求アカウント状態
echo "=== 3. 請求アカウント状態 ==="
gcloud billing projects describe sacred-sol-475115-e2
echo ""

# 4. 有効化されたAPI一覧
echo "=== 4. 有効化されたAPI（7個必要） ==="
gcloud services list --enabled --project=sacred-sol-475115-e2 | grep -E '(cloudbuild|run|sqladmin|secretmanager|cloudkms|compute|artifactregistry)'
echo ""

# 5. OAuth 2.0クライアント一覧（作成後のみ）
echo "=== 5. OAuth 2.0クライアント ==="
echo "（Google Cloud Consoleで確認してください）"
echo "URL: https://console.cloud.google.com/apis/credentials?project=sacred-sol-475115-e2"
echo ""

# 6. 全設定サマリー
echo "=== 6. 全設定サマリー ==="
cat <<EOF
プロジェクトID: $(gcloud config get-value project)
リージョン: $(gcloud config get-value compute/region)
ゾーン: $(gcloud config get-value compute/zone)
アカウント: $(gcloud config get-value account)
EOF
echo ""

# 7. 環境変数ファイルの確認
echo "=== 7. 環境変数ファイルの確認 ==="
if [ -f "../frontend/.env.local" ]; then
  echo "✅ frontend/.env.local が存在します"
  echo "   設定されている変数（値は非表示）:"
  grep -E '^[A-Z_]+=' ../frontend/.env.local | sed 's/=.*/=***HIDDEN***/'
else
  echo "❌ frontend/.env.local が見つかりません"
fi
echo ""

if [ -f "../backend/.env" ]; then
  echo "✅ backend/.env が存在します"
  echo "   設定されている変数（値は非表示）:"
  grep -E '^[A-Z_]+=' ../backend/.env | sed 's/=.*/=***HIDDEN***/'
else
  echo "❌ backend/.env が見つかりません"
fi
echo ""

echo "============================================"
echo "確認完了"
echo "============================================"
