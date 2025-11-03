# 🔧 GCP デプロイメント トラブルシューティングガイド

## 目次

- [よくあるエラーと解決方法](#よくあるエラーと解決方法)
- [デプロイ前の問題](#デプロイ前の問題)
- [Cloud SQL関連の問題](#cloud-sql関連の問題)
- [Cloud Run関連の問題](#cloud-run関連の問題)
- [認証関連の問題](#認証関連の問題)
- [ビルド関連の問題](#ビルド関連の問題)
- [パフォーマンスの問題](#パフォーマンスの問題)
- [費用関連の問題](#費用関連の問題)
- [デバッグコマンド集](#デバッグコマンド集)
- [緊急時の対応](#緊急時の対応)

---

## よくあるエラーと解決方法

### 1. ERROR: (gcloud) The project property is not set

**エラーメッセージ**:
```
ERROR: (gcloud) The project property is not currently set.
```

**原因**: プロジェクトIDが設定されていない

**解決方法**:
```bash
# プロジェクトIDを設定
gcloud config set project YOUR_PROJECT_ID

# 確認
gcloud config get-value project
```

---

### 2. Permission denied エラー

**エラーメッセージ**:
```
ERROR: (gcloud) User does not have permission to access projects
```

**原因**: 必要な権限が不足

**解決方法**:
```bash
# 現在のアカウントを確認
gcloud auth list

# 再認証
gcloud auth login

# 必要なロールを付与（プロジェクトオーナーの場合）
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="user:YOUR_EMAIL" \
  --role="roles/owner"
```

---

### 3. Billing account is not found

**エラーメッセージ**:
```
ERROR: Billing account is not found
```

**原因**: 請求アカウントがリンクされていない

**解決方法**:
```bash
# 請求アカウントを確認
gcloud billing accounts list

# プロジェクトにリンク
gcloud billing projects link PROJECT_ID \
  --billing-account=BILLING_ACCOUNT_ID
```

---

## デプロイ前の問題

### Docker ビルドが失敗する

**問題**: `docker build`コマンドでエラー

**チェックポイント**:

1. **Dockerデーモンが起動しているか**
```bash
docker ps
# エラーの場合: Docker Desktopを起動
```

2. **package.jsonが存在するか**
```bash
ls frontend/package.json
ls backend/requirements.txt
```

3. **Dockerfileのパスが正しいか**
```bash
cd frontend  # frontendディレクトリに移動してから
docker build -t test .
```

---

### gcloud コマンドが見つからない

**問題**: `command not found: gcloud`

**解決方法**:

**macOS**:
```bash
# パスを追加
echo 'source ~/google-cloud-sdk/path.bash.inc' >> ~/.zshrc
source ~/.zshrc
```

**Windows**:
```
# 環境変数PATHに以下を追加
C:\Users\YOUR_NAME\AppData\Local\Google\Cloud SDK\google-cloud-sdk\bin
```

---

## Cloud SQL関連の問題

### 1. データベース接続エラー

**エラーメッセージ**:
```
sqlalchemy.exc.OperationalError: connection to server failed
```

**解決方法**:

1. **Cloud SQL Admin APIが有効か確認**
```bash
gcloud services enable sqladmin.googleapis.com
```

2. **Cloud SQLインスタンスが起動しているか**
```bash
gcloud sql instances describe YOUR_INSTANCE_NAME
# STATUSがRUNNABLEであることを確認
```

3. **Cloud Runサービスに接続が設定されているか**
```bash
gcloud run services update backend \
  --add-cloudsql-instances PROJECT_ID:REGION:INSTANCE_NAME \
  --region asia-northeast1
```

4. **DATABASE_URLが正しいか**
```bash
# Secret Managerの値を確認
gcloud secrets versions access latest --secret="database-url"
```

---

### 2. Alembic マイグレーションエラー

**エラー**: `alembic.util.exc.CommandError: Can't locate revision identified by`

**解決方法**:

1. **データベースを初期化**
```bash
# Cloud Run Jobsでマイグレーション実行
gcloud run jobs execute db-migration --region asia-northeast1
```

2. **手動でマイグレーション確認**
```bash
# Cloud SQL Proxyを使用
./cloud-sql-proxy --port 5432 PROJECT_ID:REGION:INSTANCE_NAME &

# psqlで接続
PGPASSWORD=YOUR_PASSWORD psql -h localhost -U app_user -d codereviewer_db

# テーブル確認
\dt
```

---

### 3. Cloud SQL接続数の上限エラー

**エラー**: `FATAL: remaining connection slots are reserved`

**解決方法**:

1. **接続数を確認**
```bash
gcloud sql operations list --instance=INSTANCE_NAME
```

2. **インスタンスを再起動**
```bash
gcloud sql instances restart INSTANCE_NAME
```

3. **接続プール設定を調整**（backend）
```python
# app/database.py
SQLALCHEMY_DATABASE_URL = "postgresql+asyncpg://..."
engine = create_async_engine(
    SQLALCHEMY_DATABASE_URL,
    pool_size=5,  # 接続プールサイズを減らす
    max_overflow=0
)
```

---

## Cloud Run関連の問題

### 1. Cloud Run サービスが起動しない

**エラー**: `The user-provided container failed to start and listen on the port`

**解決方法**:

1. **ポート設定を確認**
```dockerfile
# Dockerfile
EXPOSE 3000  # Frontendは3000
EXPOSE 8000  # Backendは8000

ENV PORT=3000
```

2. **ヘルスチェックエンドポイントを確認**
```bash
# Backend main.py に追加
@app.get("/health")
async def health_check():
    return {"status": "healthy"}
```

3. **ログを確認**
```bash
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=frontend" \
  --limit 50
```

---

### 2. メモリ不足エラー

**エラー**: `Container exceeded memory limit`

**解決方法**:

1. **メモリ割り当てを増やす**
```bash
# Frontend
gcloud run services update frontend \
  --memory 1Gi \
  --region asia-northeast1

# Backend
gcloud run services update backend \
  --memory 2Gi \
  --region asia-northeast1
```

2. **Next.jsの最適化**
```javascript
// next.config.ts
module.exports = {
  output: 'standalone',
  experimental: {
    optimizeCss: true,
  }
}
```

---

### 3. コールドスタート問題

**問題**: 初回アクセスが遅い（5-10秒）

**解決方法**:

1. **最小インスタンス数を設定**
```bash
gcloud run services update frontend \
  --min-instances 1 \
  --region asia-northeast1
```

2. **CPUを常時割り当て**
```bash
gcloud run services update backend \
  --cpu-throttling=false \
  --region asia-northeast1
```

---

## 認証関連の問題

### 1. Google OAuth エラー

**エラー**: `Error 400: redirect_uri_mismatch`

**解決方法**:

1. **Cloud RunのURLを確認**
```bash
FRONTEND_URL=$(gcloud run services describe frontend \
  --region asia-northeast1 \
  --format="value(status.url)")
echo $FRONTEND_URL
```

2. **Google Cloud Consoleで設定**
- APIs & Services → Credentials
- OAuth 2.0 Client IDを編集
- Authorized redirect URIsに追加:
```
https://YOUR-FRONTEND-URL/api/auth/callback/google
```

3. **環境変数を更新**
```bash
gcloud run services update frontend \
  --set-env-vars "NEXTAUTH_URL=$FRONTEND_URL" \
  --region asia-northeast1
```

---

### 2. NEXTAUTH_SECRET エラー

**エラー**: `[next-auth][error][JWT_SESSION_ERROR]`

**解決方法**:

1. **シークレットを再生成**
```bash
# 新しいシークレットを生成
NEXTAUTH_SECRET=$(openssl rand -base64 32)

# Secret Managerを更新
echo -n "$NEXTAUTH_SECRET" | gcloud secrets versions add nextauth-secret --data-file=-

# Cloud Runサービスを再デプロイ
gcloud run services update frontend --region asia-northeast1
gcloud run services update backend --region asia-northeast1
```

---

### 3. CORS エラー

**エラー**: `Access to fetch at ... from origin ... has been blocked by CORS policy`

**解決方法**:

1. **BackendのCORS設定を更新**
```bash
gcloud run services update backend \
  --set-env-vars "CORS_ORIGINS=$FRONTEND_URL" \
  --region asia-northeast1
```

2. **FastAPIのCORS設定を確認**
```python
# app/main.py
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("CORS_ORIGINS")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## ビルド関連の問題

### 1. Cloud Build タイムアウト

**エラー**: `ERROR: build exceeded timeout`

**解決方法**:

```bash
# タイムアウトを延長
gcloud builds submit \
  --tag asia-northeast1-docker.pkg.dev/PROJECT_ID/REPO/IMAGE \
  --timeout=30m
```

---

### 2. Artifact Registry へのプッシュ失敗

**エラー**: `denied: Permission artifactregistry.repositories.uploadArtifacts`

**解決方法**:

```bash
# 認証を設定
gcloud auth configure-docker asia-northeast1-docker.pkg.dev

# サービスアカウントに権限付与
gcloud artifacts repositories add-iam-policy-binding code-review-repo \
  --location=asia-northeast1 \
  --member="serviceAccount:SERVICE_ACCOUNT_EMAIL" \
  --role="roles/artifactregistry.writer"
```

---

### 3. イメージサイズが大きすぎる

**問題**: Dockerイメージが1GB以上

**解決方法**:

1. **マルチステージビルドを使用**
2. **.dockerignoreを確認**
3. **Alpine Linuxベースイメージを使用**

```dockerfile
# 最適化例
FROM node:18-alpine AS builder
# ビルド処理

FROM node:18-alpine AS runner
# 実行に必要なファイルのみコピー
```

---

## パフォーマンスの問題

### 1. レスポンスが遅い

**診断方法**:

```bash
# Cloud Runメトリクスを確認
gcloud run services describe frontend \
  --region asia-northeast1 \
  --format="value(status.traffic)"

# Cloud Monitoringでレイテンシを確認
```

**解決方法**:

1. **CDNを使用（静的アセット）**
2. **データベースインデックスを追加**
3. **キャッシングを実装**

---

### 2. 頻繁な503エラー

**原因**: リクエスト処理能力の不足

**解決方法**:

```bash
# 最大インスタンス数を増やす
gcloud run services update backend \
  --max-instances 50 \
  --region asia-northeast1

# 同時実行数を調整
gcloud run services update backend \
  --concurrency 100 \
  --region asia-northeast1
```

---

## 費用関連の問題

### 1. 予想以上の課金

**確認方法**:

```bash
# 現在の請求額を確認
gcloud billing accounts get-billing-info BILLING_ACCOUNT_ID

# プロジェクトの費用詳細
gcloud billing projects describe PROJECT_ID
```

**コスト削減方法**:

1. **最小インスタンス数を0に**
```bash
gcloud run services update frontend --min-instances 0 --region asia-northeast1
```

2. **Cloud SQLをf1-microに変更**
```bash
gcloud sql instances patch INSTANCE_NAME --tier=db-f1-micro
```

3. **不要なリビジョンを削除**
```bash
gcloud run revisions delete REVISION_NAME --region asia-northeast1
```

---

## デバッグコマンド集

### プロジェクト状態の確認

```bash
# プロジェクト情報
gcloud projects describe PROJECT_ID

# 有効なAPI一覧
gcloud services list --enabled

# IAMポリシー
gcloud projects get-iam-policy PROJECT_ID

# リソース一覧
gcloud asset list --project=PROJECT_ID
```

### Cloud Run デバッグ

```bash
# サービス詳細
gcloud run services describe SERVICE_NAME --region REGION

# リビジョン一覧
gcloud run revisions list --service SERVICE_NAME --region REGION

# トラフィック分配
gcloud run services describe SERVICE_NAME \
  --region REGION \
  --format="value(status.traffic)"

# ログストリーミング
gcloud logs tail --resource-type=cloud_run_revision \
  --service-name=SERVICE_NAME
```

### Cloud SQL デバッグ

```bash
# インスタンス情報
gcloud sql instances describe INSTANCE_NAME

# 操作履歴
gcloud sql operations list --instance=INSTANCE_NAME

# バックアップ一覧
gcloud sql backups list --instance=INSTANCE_NAME

# フラグ設定
gcloud sql instances describe INSTANCE_NAME \
  --format="value(settings.databaseFlags)"
```

### Secret Manager デバッグ

```bash
# シークレット一覧
gcloud secrets list

# シークレットのバージョン
gcloud secrets versions list SECRET_NAME

# シークレットの値（デバッグ用）
gcloud secrets versions access latest --secret=SECRET_NAME
```

---

## 緊急時の対応

### 1. サービス完全停止時

**手順**:

1. **ログを確認**
```bash
gcloud logging read "severity>=ERROR" --limit 100
```

2. **前のバージョンにロールバック**
```bash
# 安定版リビジョンを確認
gcloud run revisions list --service frontend --region asia-northeast1

# トラフィックを戻す
gcloud run services update-traffic frontend \
  --to-revisions STABLE_REVISION=100 \
  --region asia-northeast1
```

3. **最小構成で再起動**
```bash
# 環境変数を最小限に
gcloud run services update frontend \
  --clear-env-vars \
  --set-env-vars "NEXTAUTH_URL=URL,NODE_ENV=production" \
  --region asia-northeast1
```

---

### 2. データベース接続不能時

**手順**:

1. **Cloud SQLを再起動**
```bash
gcloud sql instances restart INSTANCE_NAME
```

2. **バックアップから復元**
```bash
# 最新のバックアップを確認
gcloud sql backups list --instance=INSTANCE_NAME

# 復元
gcloud sql backups restore BACKUP_ID --restore-instance=INSTANCE_NAME
```

---

### 3. 課金停止された場合

**手順**:

1. **請求アカウントを確認**
```bash
gcloud billing accounts list
```

2. **支払い方法を更新**
- Google Cloud Console → Billing → Payment methods

3. **プロジェクトを再有効化**
```bash
gcloud billing projects link PROJECT_ID \
  --billing-account=BILLING_ACCOUNT_ID
```

---

## よくある質問（FAQ）

### Q1: デプロイにどれくらい時間がかかりますか？

**A**: 初回は全体で3-4時間。慣れれば1-2時間で完了します。

### Q2: 無料枠で何ヶ月使えますか？

**A**: $300クレジットで約2-3ヶ月（使用頻度による）

### Q3: 本番環境への移行は？

**A**: このガイドの設定で小規模本番環境として使用可能。スケーリングが必要な場合はGKEへの移行を検討。

### Q4: バックアップはどうすればいい？

**A**: Cloud SQLは自動バックアップ設定済み。アプリケーションコードはGitで管理。

### Q5: モニタリングツールは？

**A**: Cloud Monitoring（無料枠あり）またはDatadog、New Relicなどのサードパーティツール。

---

## サポート連絡先

- **GitHub Issues**: https://github.com/kiccho-hub/code-review-demo/issues
- **Google Cloud Support**: https://cloud.google.com/support
- **Stack Overflow**: タグ `google-cloud-run`, `cloud-sql`

---

**最終更新**: 2024年11月
**バージョン**: 1.0.0