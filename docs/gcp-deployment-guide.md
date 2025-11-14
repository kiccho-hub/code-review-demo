# GCP デプロイメント実践ガイド

## 目次

- [前提条件](#前提条件)
- [環境変数の準備](#環境変数の準備)
- [バックエンドのビルド・デプロイ](#バックエンドのビルドデプロイ)
  - [ステップ1: Dockerイメージのビルド](#ステップ1-dockerイメージのビルド)
  - [ステップ2: イメージダイジェストの取得](#ステップ2-イメージダイジェストの取得)
  - [ステップ3: service.yamlの更新](#ステップ3-serviceyamlの更新)
  - [ステップ4: Cloud Runへデプロイ](#ステップ4-cloud-runへデプロイ)
  - [ステップ5: デプロイの確認](#ステップ5-デプロイの確認)
- [フロントエンドのビルド・デプロイ](#フロントエンドのビルドデプロイ)
  - [ステップ1: Dockerイメージのビルド](#ステップ1-dockerイメージのビルド-1)
  - [ステップ2: イメージダイジェストの取得](#ステップ2-イメージダイジェストの取得-1)
  - [ステップ3: service.yamlの更新](#ステップ3-serviceyamlの更新-1)
  - [ステップ4: Cloud Runへデプロイ](#ステップ4-cloud-runへデプロイ-1)
  - [ステップ5: デプロイの確認](#ステップ5-デプロイの確認-1)
- [データベースマイグレーション](#データベースマイグレーション)
- [動作確認](#動作確認)
- [トラブルシューティング](#トラブルシューティング)
  - [問題1: ログインできない](#問題1-ログインできない)
  - [問題2: デプロイしても最新コードが反映されない](#問題2-デプロイしても最新コードが反映されない)
  - [問題3: CORSエラーが発生する](#問題3-corsエラーが発生する)
  - [問題4: Cloud SQLに接続できない](#問題4-cloud-sqlに接続できない)
  - [問題5: OAuth認証でリダイレクトURIエラー](#問題5-oauth認証でリダイレクトuriエラー)
  - [問題6: ARMアーキテクチャエラー](#問題6-armアーキテクチャエラー-exec-format-error)
  - [問題7: Secret Managerにアクセスできない](#問題7-secret-managerにアクセスできない)

---

## 前提条件

このガイドは以下が完了していることを前提としています：

- ✅ GCPプロジェクトが作成済み
- ✅ Cloud Run、Cloud SQL、Artifact Registry、Secret Managerが有効化済み
- ✅ Cloud SQLインスタンス作成済み（codereviewer-db）
- ✅ Secret Managerにシークレット登録済み（db-password, nextauth-secret, google-client-id, google-client-secret）
- ✅ Google OAuth 2.0認証情報が設定済み
- ✅ gcloud CLIがインストール・認証済み

### 環境情報の確認

```bash
# プロジェクトID確認
gcloud config get-value project

# リージョン確認
gcloud config get-value compute/region

# 認証アカウント確認
gcloud auth list
```

**想定値（この例での設定）**:
- プロジェクトID: your-project-id
- リージョン: asia-northeast1
- Artifact Registryリポジトリ: code-review-demo
- Cloud SQLインスタンス名: codereviewer-db

---

## 環境変数の準備

デプロイ時に使用する環境変数を準備します。

### バックエンド環境変数

| 変数名 | 説明 | 取得方法 |
|--------|------|----------|
| CLOUD_SQL_CONNECTION_NAME | Cloud SQL接続名 | gcloud sql instances describe codereviewer-db --format="value(connectionName)" |
| DB_USER | データベースユーザー名 | 通常は codereviewer |
| DB_NAME | データベース名 | 通常は codereviewer_db |
| CORS_ORIGINS | フロントエンドURL | https://code-review-frontend-PROJECT_NUMBER.asia-northeast1.run.app |
| GCP_PROJECT_ID | GCPプロジェクトID | gcloud config get-value project |

### フロントエンド環境変数

| 変数名 | 説明 | 取得方法 |
|--------|------|----------|
| NEXTAUTH_URL | フロントエンドURL | https://code-review-frontend-PROJECT_NUMBER.asia-northeast1.run.app |
| BACKEND_API_URL | バックエンドURL | https://code-review-backend-PROJECT_NUMBER.asia-northeast1.run.app |

**⚠️ 重要**: プロジェクト番号（PROJECT_NUMBER）は以下で確認できます：

```bash
gcloud projects describe $(gcloud config get-value project) --format="value(projectNumber)"
```

---

## バックエンドのビルド・デプロイ

### ステップ1: Dockerイメージのビルド

バックエンドディレクトリに移動してDockerイメージをビルドします。

```bash
cd backend

# Cloud Buildでイメージをビルド
gcloud builds submit \
  --tag asia-northeast1-docker.pkg.dev/$(gcloud config get-value project)/code-review-demo/code-review-backend:latest \
  --timeout=20m
```

**⚠️ ARM Mac (M1/M2/M3) の場合**:

```bash
# ARMアーキテクチャ対応のビルド
docker buildx build \
  --platform linux/amd64 \
  --tag asia-northeast1-docker.pkg.dev/$(gcloud config get-value project)/code-review-demo/code-review-backend:latest \
  --push \
  .
```

**所要時間**: 約5-10分

### ステップ2: イメージダイジェストの取得

ビルドしたイメージのSHA256ダイジェストを取得します。

```bash
gcloud artifacts docker images describe \
  asia-northeast1-docker.pkg.dev/$(gcloud config get-value project)/code-review-demo/code-review-backend:latest \
  --format="value(image_summary.digest)"
```

**出力例**:
```
sha256:27a2369b7cde9cd70f99ba7b5697e96e49fffb1efd872b0745f8487a5879f788
```

**⚠️ このSHA256をメモしてください**。次のステップで使用します。

### ステップ3: service.yamlの更新

backend/service.yamlを編集し、イメージのSHA256を更新します。

```bash
# エディタで開く
code backend/service.yaml  # VS Code
# または
vim backend/service.yaml
```

**更新箇所（Line 24付近）**:

```yaml
containers:
  - image: asia-northeast1-docker.pkg.dev/PROJECT_ID/code-review-demo/code-review-backend@sha256:REPLACE_WITH_DIGEST
```

**その他の確認事項**:

1. **CORS_ORIGINS** (Line 43付近):
   ```yaml
   - name: CORS_ORIGINS
     value: https://code-review-frontend-PROJECT_NUMBER.asia-northeast1.run.app
   ```

2. **CLOUD_SQL_CONNECTION_NAME** (Line 31付近):
   ```yaml
   - name: CLOUD_SQL_CONNECTION_NAME
     value: your-project-id:asia-northeast1:codereviewer-db
   ```

3. **annotations** (Line 16付近):
   ```yaml
   run.googleapis.com/cloudsql-instances: your-project-id:asia-northeast1:codereviewer-db
   ```

### ステップ4: Cloud Runへデプロイ

更新したservice.yamlを使用してデプロイします。

```bash
gcloud run services replace service.yaml \
  --region=asia-northeast1 \
  --project=$(gcloud config get-value project)
```

**所要時間**: 約3-5分

### ステップ5: デプロイの確認

新しいリビジョンが作成されたか確認します。

```bash
# リビジョン一覧を確認
gcloud run revisions list \
  --service=code-review-backend \
  --region=asia-northeast1 \
  --format="table(REVISION,ACTIVE,DEPLOYED)" \
  --limit=3

# 使用中のイメージを確認
gcloud run revisions describe $(gcloud run revisions list \
  --service=code-review-backend \
  --region=asia-northeast1 \
  --limit=1 \
  --format="value(name)") \
  --region=asia-northeast1 \
  --format="value(spec.containers[0].image)"
```

**✅ 確認ポイント**:
- 最新のリビジョンがACTIVE: yes
- SHA256がステップ2で取得した値と一致

---

## フロントエンドのビルド・デプロイ

### ステップ1: Dockerイメージのビルド

フロントエンドディレクトリに移動してDockerイメージをビルドします。

```bash
cd frontend

# Cloud Buildでイメージをビルド
gcloud builds submit \
  --tag asia-northeast1-docker.pkg.dev/$(gcloud config get-value project)/code-review-demo/code-review-frontend:latest \
  --timeout=20m
```

**⚠️ ARM Mac (M1/M2/M3) の場合**:

```bash
# ARMアーキテクチャ対応のビルド
docker buildx build \
  --platform linux/amd64 \
  --tag asia-northeast1-docker.pkg.dev/$(gcloud config get-value project)/code-review-demo/code-review-frontend:latest \
  --push \
  .
```

**所要時間**: 約10-15分

### ステップ2: イメージダイジェストの取得

ビルドしたイメージのSHA256ダイジェストを取得します。

```bash
gcloud artifacts docker images describe \
  asia-northeast1-docker.pkg.dev/$(gcloud config get-value project)/code-review-demo/code-review-frontend:latest \
  --format="value(image_summary.digest)"
```

**出力例**:
```
sha256:9b0cf4806e83eed8d4ae59b7283befb0d4bbef3ec639c076de80e4cfc6514e60
```

**⚠️ このSHA256をメモしてください**。

### ステップ3: service.yamlの更新

frontend/service.yamlを編集し、イメージのSHA256を更新します。

```bash
# エディタで開く
code frontend/service.yaml  # VS Code
# または
vim frontend/service.yaml
```

**更新箇所（Line 30付近）**:

```yaml
containers:
  - image: asia-northeast1-docker.pkg.dev/PROJECT_ID/code-review-demo/code-review-frontend@sha256:REPLACE_WITH_DIGEST
```

**その他の確認事項**:

1. **NEXTAUTH_URL** (Line 47付近):
   ```yaml
   - name: NEXTAUTH_URL
     value: https://code-review-frontend-PROJECT_NUMBER.asia-northeast1.run.app
   ```

2. **BACKEND_API_URL** (Line 74付近):
   ```yaml
   - name: BACKEND_API_URL
     value: https://code-review-backend-PROJECT_NUMBER.asia-northeast1.run.app
   ```

### ステップ4: Cloud Runへデプロイ

更新したservice.yamlを使用してデプロイします。

```bash
gcloud run services replace service.yaml \
  --region=asia-northeast1 \
  --project=$(gcloud config get-value project)
```

**所要時間**: 約3-5分

### ステップ5: デプロイの確認

新しいリビジョンが作成されたか確認します。

```bash
# リビジョン一覧を確認
gcloud run revisions list \
  --service=code-review-frontend \
  --region=asia-northeast1 \
  --format="table(REVISION,ACTIVE,DEPLOYED)" \
  --limit=3

# 使用中のイメージを確認
gcloud run revisions describe $(gcloud run revisions list \
  --service=code-review-frontend \
  --region=asia-northeast1 \
  --limit=1 \
  --format="value(name)") \
  --region=asia-northeast1 \
  --format="value(spec.containers[0].image)"
```

**✅ 確認ポイント**:
- 最新のリビジョンがACTIVE: yes
- SHA256がステップ2で取得した値と一致

---

## データベースマイグレーション

デプロイ後、データベーススキーマを最新状態にマイグレーションします。

```bash
cd backend

# 環境変数を設定
export DB_HOST=127.0.0.1
export DB_PORT=5433
export DB_USER=codereviewer
export DB_PASSWORD="YOUR_DB_PASSWORD"
export DB_NAME=codereviewer_db

# Cloud SQL Proxy起動（別ターミナル）
cloud-sql-proxy your-project-id:asia-northeast1:codereviewer-db --port=5433
```

**別のターミナルで**:

```bash
cd backend
source venv/bin/activate

# マイグレーション実行
DATABASE_URL="postgresql+asyncpg://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}" \
alembic upgrade head

# 確認
DATABASE_URL="postgresql+asyncpg://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}" \
alembic current
```

---

## 動作確認

### 1. バックエンドのヘルスチェック

```bash
curl https://code-review-backend-PROJECT_NUMBER.asia-northeast1.run.app/health
```

### 2. フロントエンドへのアクセス

ブラウザで以下にアクセス：

```
https://code-review-frontend-PROJECT_NUMBER.asia-northeast1.run.app
```

### 3. ログイン機能の確認

```
https://code-review-frontend-PROJECT_NUMBER.asia-northeast1.run.app/login
```

---

## トラブルシューティング

### 問題1: ログインできない

**症状**:
- Google OAuth認証画面にリダイレクトされない
- 認証後にエラーページが表示される

**原因1: NEXTAUTH_URLが間違っている**

```bash
# 実際のフロントエンドURLを確認
gcloud run services describe code-review-frontend \
  --region=asia-northeast1 \
  --format="value(status.url)"

# service.yamlの確認
grep -A 1 "NEXTAUTH_URL" frontend/service.yaml
```

**対処方法**: frontend/service.yamlを修正して再デプロイ

---

**原因2: Google OAuth 2.0のリダイレクトURIが未登録**

1. Google Cloud Console - 認証情報にアクセス
2. OAuth 2.0 クライアントIDを選択
3. 以下のURIを追加：
   ```
   https://code-review-frontend-PROJECT_NUMBER.asia-northeast1.run.app/api/auth/callback/google
   ```

---

**原因3: バックエンドのCORS設定が間違っている**

```bash
# バックエンドのCORS設定を確認
grep -A 1 "CORS_ORIGINS" backend/service.yaml
```

**対処方法**: backend/service.yamlを修正して再デプロイ

---

### 問題2: デプロイしても最新コードが反映されない

**症状**:
- Cloud Buildでビルドしたのに古いコードが動いている
- 修正したバグが直っていない

**原因: service.yamlのイメージSHA256が古い**

**確認方法**:

```bash
# 最新のイメージダイジェストを取得
gcloud artifacts docker images describe \
  asia-northeast1-docker.pkg.dev/$(gcloud config get-value project)/code-review-demo/code-review-backend:latest \
  --format="value(image_summary.digest)"

# service.yamlのイメージを確認
grep "image:" backend/service.yaml
```

**対処方法**:

1. 最新のダイジェストを取得
2. service.yamlのSHA256を更新
3. 再デプロイ

---

### 問題3: CORSエラーが発生する

**症状**:
- ブラウザコンソールにblocked by CORS policyエラー

**原因: バックエンドのCORS_ORIGINSが間違っている**

```bash
# フロントエンドの実際のURL
gcloud run services describe code-review-frontend \
  --region=asia-northeast1 \
  --format="value(status.url)"

# バックエンドのCORS_ORIGINS設定
grep -A 1 "CORS_ORIGINS" backend/service.yaml
```

**対処方法**: 両者が一致するように修正

---

### 問題4: Cloud SQLに接続できない

**症状**:
- データベース操作が全て失敗する
- could not connect to serverエラー

**原因1: Cloud SQL接続名が間違っている**

```bash
# 正しい接続名を取得
gcloud sql instances describe codereviewer-db \
  --format="value(connectionName)"

# service.yamlの確認
grep -A 1 "CLOUD_SQL_CONNECTION_NAME" backend/service.yaml
```

**対処方法**: backend/service.yamlの接続名とannotationsを修正

---

**原因2: サービスアカウントに権限がない**

```bash
# サービスアカウントを確認
SERVICE_ACCOUNT=$(gcloud run services describe code-review-backend \
  --region=asia-northeast1 \
  --format="value(spec.template.spec.serviceAccountName)")

# 権限を付与
gcloud projects add-iam-policy-binding $(gcloud config get-value project) \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/cloudsql.client"
```

---

### 問題5: OAuth認証でリダイレクトURIエラー

**症状**:
- Error 400: redirect_uri_mismatch

**原因: リダイレクトURIが未登録**

1. Google Cloud Console - 認証情報
2. OAuth 2.0クライアントIDを選択
3. 以下を追加：
   ```
   https://code-review-frontend-PROJECT_NUMBER.asia-northeast1.run.app/api/auth/callback/google
   ```

---

### 問題6: ARMアーキテクチャエラー (exec format error)

**症状**:
- コンテナが起動しない
- exec format errorエラー

**原因: ARM Macでビルドしたイメージ**

**対処方法**:

```bash
# Cloud Buildを使用（推奨）
gcloud builds submit \
  --tag asia-northeast1-docker.pkg.dev/$(gcloud config get-value project)/code-review-demo/code-review-backend:latest

# またはDocker Buildx
docker buildx build \
  --platform linux/amd64 \
  --tag asia-northeast1-docker.pkg.dev/$(gcloud config get-value project)/code-review-demo/code-review-backend:latest \
  --push \
  .
```

---

### 問題7: Secret Managerにアクセスできない

**症状**:
- Permission denied on secretエラー

**原因: サービスアカウントに権限がない**

```bash
# サービスアカウントを確認
SERVICE_ACCOUNT=$(gcloud run services describe code-review-backend \
  --region=asia-northeast1 \
  --format="value(spec.template.spec.serviceAccountName)")

# 権限を付与
gcloud projects add-iam-policy-binding $(gcloud config get-value project) \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/secretmanager.secretAccessor"

# KMS権限も付与
gcloud projects add-iam-policy-binding $(gcloud config get-value project) \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/cloudkms.cryptoKeyEncrypterDecrypter"
```

---

## まとめ

**重要なポイント**:

1. **service.yamlのイメージSHA256を必ず更新する**
2. **URL設定を正確にする**（NEXTAUTH_URL、BACKEND_API_URL、CORS_ORIGINS）
3. **OAuth 2.0リダイレクトURIを登録する**
4. **ARM Macではマルチアーキテクチャビルド**
5. **デプロイ後は必ず確認**（リビジョン、イメージ、ログ）
