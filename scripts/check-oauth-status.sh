#!/bin/bash

# OAuth同意画面の問題診断スクリプト
# Phase 17: OAuth同意画面問題の原因特定

set -e

PROJECT_ID="sacred-sol-475115-e2"
SUPPORT_EMAIL="t.yuki714@gmail.com"

echo "=========================================="
echo "OAuth同意画面 診断スクリプト"
echo "プロジェクト: ${PROJECT_ID}"
echo "=========================================="
echo ""

# ステップ1: 既存OAuth同意画面の確認
echo "🔍 ステップ1: 既存OAuth同意画面の確認"
echo "----------------------------------------"

if gcloud alpha iap oauth-brands list --project=${PROJECT_ID} 2>&1 | grep -q "Listed 0 items"; then
    echo "❌ OAuth同意画面が未作成です"
    OAUTH_STATUS="未作成"
elif gcloud alpha iap oauth-brands list --project=${PROJECT_ID} 2>&1 | grep -q "name:"; then
    echo "✅ OAuth同意画面が存在します"
    OAUTH_STATUS="存在"
    gcloud alpha iap oauth-brands list --project=${PROJECT_ID}
else
    echo "⚠️  OAuth同意画面の確認でエラーが発生しました"
    OAUTH_STATUS="エラー"
    gcloud alpha iap oauth-brands list --project=${PROJECT_ID} 2>&1 || true
fi

echo ""
echo "=========================================="

# ステップ2: IAP APIの有効化確認
echo "🔍 ステップ2: IAP APIの有効化確認"
echo "----------------------------------------"

if gcloud services list --enabled --project=${PROJECT_ID} | grep -q "iap.googleapis.com"; then
    echo "✅ IAP APIが有効化されています"
    IAP_STATUS="有効"
else
    echo "❌ IAP APIが有効化されていません"
    IAP_STATUS="無効"
fi

echo ""
echo "=========================================="

# 診断結果と推奨アクション
echo "📋 診断結果と推奨アクション"
echo "----------------------------------------"
echo "OAuth同意画面: ${OAUTH_STATUS}"
echo "IAP API: ${IAP_STATUS}"
echo ""

if [ "${OAUTH_STATUS}" = "未作成" ]; then
    echo "【ケース1: OAuth同意画面が未作成】"
    echo ""
    echo "推奨アクション: CLIでOAuth同意画面を作成"
    echo ""
    echo "実行コマンド:"
    echo "  gcloud alpha iap oauth-brands create \\"
    echo "    --application_title=\"Code Review Demo\" \\"
    echo "    --support_email=\"${SUPPORT_EMAIL}\" \\"
    echo "    --project=${PROJECT_ID}"
    echo ""
    echo "作成後の確認URL:"
    echo "  https://console.cloud.google.com/apis/credentials/consent?project=${PROJECT_ID}"
    echo ""
elif [ "${OAUTH_STATUS}" = "存在" ]; then
    echo "【ケース2: OAuth同意画面は存在するがアクセスできない】"
    echo ""
    echo "推奨アクション1: Webコンソールから再度アクセスを試す"
    echo "  https://console.cloud.google.com/apis/credentials/consent?project=${PROJECT_ID}"
    echo ""
    echo "推奨アクション2: OAuth同意画面を削除して再作成"
    echo "  (既存のBRAND_NAMEを上記の出力から取得してください)"
    echo ""
    echo "削除コマンド:"
    echo "  gcloud alpha iap oauth-brands delete [BRAND_NAME] \\"
    echo "    --project=${PROJECT_ID}"
    echo ""
    echo "再作成コマンド:"
    echo "  gcloud alpha iap oauth-brands create \\"
    echo "    --application_title=\"Code Review Demo\" \\"
    echo "    --support_email=\"${SUPPORT_EMAIL}\" \\"
    echo "    --project=${PROJECT_ID}"
    echo ""
elif [ "${OAUTH_STATUS}" = "エラー" ]; then
    echo "【ケース3: OAuth同意画面の確認でエラー】"
    echo ""
    echo "推奨アクション: Cloud Shellから実行を試す"
    echo "  https://console.cloud.google.com/?cloudshell=true"
    echo ""
    echo "Cloud Shell実行コマンド:"
    echo "  gcloud config set project ${PROJECT_ID}"
    echo "  gcloud alpha iap oauth-brands create \\"
    echo "    --application_title=\"Code Review Demo\" \\"
    echo "    --support_email=\"${SUPPORT_EMAIL}\""
    echo ""
fi

if [ "${IAP_STATUS}" = "無効" ]; then
    echo "【追加アクション: IAP APIの有効化】"
    echo ""
    echo "実行コマンド:"
    echo "  gcloud services enable iap.googleapis.com --project=${PROJECT_ID}"
    echo ""
    echo "有効化後、5分待ってからOAuth同意画面にアクセスしてください。"
    echo ""
fi

echo "=========================================="
echo "診断完了"
echo "=========================================="
