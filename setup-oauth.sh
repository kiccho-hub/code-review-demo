#!/bin/bash

# ====================================
# Google OAuth設定スクリプト
# ====================================

echo "================================================"
echo "Google OAuth認証情報セットアップスクリプト"
echo "================================================"
echo ""

# 正しいフロントエンドURLを確認
FRONTEND_URL=$(gcloud run services describe code-review-frontend --region=asia-northeast1 --format="value(status.url)")

if [ -z "$FRONTEND_URL" ]; then
  echo "❌ Error: フロントエンドサービスが見つかりません"
  exit 1
fi

echo "📌 フロントエンドURL: $FRONTEND_URL"
echo ""

echo "================================================"
echo "🔐 Google Cloud ConsoleでOAuth認証情報を作成"
echo "================================================"
echo ""
echo "1️⃣ 以下のURLをブラウザで開いてください:"
echo "   https://console.cloud.google.com/apis/credentials?project=sacred-sol-475115-e2"
echo ""
echo "2️⃣ 「認証情報を作成」→「OAuth クライアント ID」をクリック"
echo ""
echo "3️⃣ 以下の設定を入力:"
echo "   ▸ アプリケーションの種類: ウェブアプリケーション"
echo "   ▸ 名前: code-review-demo"
echo "   ▸ 承認済みの JavaScript 生成元:"
echo "     $FRONTEND_URL"
echo "   ▸ 承認済みのリダイレクトURI:"
echo "     $FRONTEND_URL/api/auth/callback/google"
echo ""
echo "4️⃣ 「作成」をクリックしてClient IDとClient Secretを取得"
echo ""
echo "================================================"

# ユーザーから認証情報を入力してもらう
echo ""
read -p "🔑 Google Client ID を入力してください: " CLIENT_ID
read -s -p "🔒 Google Client Secret を入力してください: " CLIENT_SECRET
echo ""
echo ""

if [ -z "$CLIENT_ID" ] || [ -z "$CLIENT_SECRET" ]; then
  echo "❌ Error: Client IDまたはClient Secretが空です"
  exit 1
fi

echo "================================================"
echo "🔧 Secret Managerに認証情報を登録中..."
echo "================================================"
echo ""

# Secret Managerに登録
echo -n "$CLIENT_ID" | gcloud secrets create google-client-id --data-file=- 2>/dev/null || {
  echo "⚠️ google-client-id は既に存在します。更新します..."
  echo -n "$CLIENT_ID" | gcloud secrets versions add google-client-id --data-file=-
}

echo -n "$CLIENT_SECRET" | gcloud secrets create google-client-secret --data-file=- 2>/dev/null || {
  echo "⚠️ google-client-secret は既に存在します。更新します..."
  echo -n "$CLIENT_SECRET" | gcloud secrets versions add google-client-secret --data-file=-
}

echo "✅ Secret Managerへの登録完了"
echo ""

echo "================================================"
echo "🚀 Cloud Runサービスを更新中..."
echo "================================================"
echo ""

# バックエンドURLを取得
BACKEND_URL=$(gcloud run services describe code-review-backend --region=asia-northeast1 --format="value(status.url)")

# Cloud Runサービスを更新
gcloud run deploy code-review-frontend \
  --image asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/code-review-frontend:latest \
  --region asia-northeast1 \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars NEXT_PUBLIC_API_URL="$BACKEND_URL",NEXTAUTH_URL="$FRONTEND_URL" \
  --set-secrets NEXTAUTH_SECRET=nextauth-secret:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-client-secret:latest \
  --memory 512Mi \
  --cpu 1 \
  --timeout 300 \
  --max-instances 10 \
  --min-instances 0

if [ $? -eq 0 ]; then
  echo ""
  echo "================================================"
  echo "✅ 設定完了!"
  echo "================================================"
  echo ""
  echo "📝 テスト方法:"
  echo "   1. $FRONTEND_URL にアクセス"
  echo "   2. 「ログイン」ボタンをクリック"
  echo "   3. Googleアカウントでログイン"
  echo ""
  echo "🔍 トラブルシューティング:"
  echo "   - ログが必要な場合: gcloud logging read --project=sacred-sol-475115-e2"
  echo "   - サービス状態確認: gcloud run services describe code-review-frontend --region=asia-northeast1"
  echo ""
else
  echo ""
  echo "❌ Error: Cloud Runサービスの更新に失敗しました"
  echo "エラーログを確認してください"
fi