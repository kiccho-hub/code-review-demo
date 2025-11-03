# GCPデプロイメントガイド

このドキュメントは、Code Review DemoアプリケーションをGoogle Cloud Platform（GCP）にデプロイする際の設定情報とトラブルシューティングをまとめたものです。Terraform化する際の参考資料として使用してください。

## 目次
1. [プロジェクト概要](#プロジェクト概要)
2. [GCP設定情報](#gcp設定情報)
3. [Docker設定](#docker設定)
4. [環境変数](#環境変数)
5. [トラブルシューティング](#トラブルシューティング)
6. [Terraform化のポイント](#terraform化のポイント)

---

## プロジェクト概要

### デプロイ済みURL
- **フロントエンド**: https://code-review-frontend-110956766371.asia-northeast1.run.app
- **バックエンド**: https://code-review-backend-110956766371.asia-northeast1.run.app

### アーキテクチャ
```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │
       ▼
┌──────────────────────────────┐
│  Cloud Run (Frontend)        │
│  Next.js 15 Standalone       │
│  Port: 3000                  │
│  Memory: 512Mi               │
└──────┬───────────────────────┘
       │
       ▼
┌──────────────────────────────┐
│  Cloud Run (Backend)         │
│  FastAPI + Uvicorn           │
│  Port: 8080                  │
│  Memory: 512Mi               │
└──────┬───────────────────────┘
       │
       ▼
┌──────────────────────────────┐
│  Cloud SQL (PostgreSQL 15)   │
│  Instance: codereviewer-db   │
│  Tier: db-f1-micro           │
└──────────────────────────────┘
```

---

## GCP設定情報

### プロジェクト基本情報
```bash
PROJECT_ID="sacred-sol-475115-e2"
REGION="asia-northeast1"
ZONE="asia-northeast1-a"
```

### 有効化したAPI
```bash
gcloud services enable compute.googleapis.com
gcloud services enable sqladmin.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable artifactregistry.googleapis.com
gcloud services enable cloudresourcemanager.googleapis.com
gcloud services enable secretmanager.googleapis.com
```

### Cloud SQL設定

#### インスタンス詳細
```bash
INSTANCE_NAME="codereviewer-db"
DATABASE_VERSION="POSTGRES_15"
TIER="db-f1-micro"
REGION="asia-northeast1"

# 作成コマンド
gcloud sql instances create codereviewer-db \
  --database-version=POSTGRES_15 \
  --tier=db-f1-micro \
  --region=asia-northeast1 \
  --root-password=$(openssl rand -base64 32) \
  --database-flags=max_connections=100
```

#### データベース・ユーザー設定
```bash
# データベース作成
gcloud sql databases create codereviewer_db \
  --instance=codereviewer-db

# ユーザー作成
DB_PASSWORD=$(openssl rand -base64 32)
gcloud sql users create codereviewer \
  --instance=codereviewer-db \
  --password="$DB_PASSWORD"

# パスワード保存（ローカルのみ）
echo "DB_PASSWORD=$DB_PASSWORD" > /tmp/db_creds.txt
```

#### 接続情報
```bash
# 接続名
CONNECTION_NAME="sacred-sol-475115-e2:asia-northeast1:codereviewer-db"

# 外部IP（ローカルからの接続用）
EXTERNAL_IP="34.180.96.217"

# Cloud Runからの接続URL（Unix Socket）
DATABASE_URL="postgresql+asyncpg://codereviewer:${DB_PASSWORD}@/codereviewer_db?host=/cloudsql/${CONNECTION_NAME}"
```

### Artifact Registry設定

```bash
REPOSITORY_NAME="code-review-demo"

# リポジトリ作成
gcloud artifacts repositories create code-review-demo \
  --repository-format=docker \
  --location=asia-northeast1 \
  --description="Code Review Demo Docker images"

# Docker認証設定
gcloud auth configure-docker asia-northeast1-docker.pkg.dev
```

### Cloud Run設定

#### バックエンド
```bash
SERVICE_NAME="code-review-backend"
IMAGE="asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/backend:latest"

gcloud run deploy code-review-backend \
  --image=${IMAGE} \
  --platform=managed \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --add-cloudsql-instances=${CONNECTION_NAME} \
  --set-env-vars="APP_NAME=Code Review Demo,DATABASE_URL=${DATABASE_URL},CORS_ORIGINS=https://code-review-frontend-110956766371.asia-northeast1.run.app,NEXTAUTH_SECRET=${NEXTAUTH_SECRET},ENVIRONMENT=production" \
  --memory=512Mi \
  --timeout=300 \
  --port=8080
```

#### フロントエンド
```bash
SERVICE_NAME="code-review-frontend"
IMAGE="asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/frontend:latest"

gcloud run deploy code-review-frontend \
  --image=${IMAGE} \
  --platform=managed \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --set-env-vars="NEXTAUTH_URL=https://code-review-frontend-110956766371.asia-northeast1.run.app,NEXTAUTH_SECRET=${NEXTAUTH_SECRET},NEXT_PUBLIC_BACKEND_URL=https://code-review-backend-110956766371.asia-northeast1.run.app" \
  --memory=512Mi \
  --timeout=300 \
  --port=3000
```

---

## Docker設定

### ビルドコマンド

**⚠️ 重要**: Cloud Run (AMD64) との互換性のため、必ず`--platform linux/amd64`フラグを使用してください。

#### バックエンド
```bash
cd backend

docker build --platform linux/amd64 \
  -t asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/backend:latest .

docker push asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/backend:latest
```

#### フロントエンド
```bash
cd frontend

docker build --platform linux/amd64 \
  -t asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/frontend:latest .

docker push asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/frontend:latest
```

### Dockerfile重要ポイント

#### backend/Dockerfile
```dockerfile
# ポート8080を使用（Cloud Run要件）
EXPOSE 8080
ENV PORT=8080

# uvicornを直接実行（シェルスクリプトは使用しない）
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]
```

**重要な変更点**:
- ポート8000 → 8080に変更（Cloud Runのデフォルト）
- start.shシェルスクリプトを削除（exec format errorを回避）
- CMDで直接uvicornを実行

#### frontend/Dockerfile
```dockerfile
# Node.jsメモリ制限を増やす（Monaco Editor対応）
ENV NODE_OPTIONS="--max-old-space-size=4096"

# マルチステージビルド
FROM node:18-alpine AS deps
FROM node:18-alpine AS builder
FROM node:18-alpine AS runner

# Standaloneモード
RUN npm run build
```

**重要な変更点**:
- メモリ制限4GB（Monaco Editorのビルドに必要）
- マルチステージビルドで最適化
- Standaloneモードで最小限のファイルセット

---

## 環境変数管理

### 環境変数一覧と管理方法

| 環境変数名 | 用途 | 管理方法 | Secret Manager | 設定値 |
|-----------|------|---------|----------------|-------|
| **バックエンド環境変数** |||||
| APP_NAME | アプリケーション名 | Cloud Run環境変数 | ❌ | `Code Review Backend` |
| DB_USER | DBユーザー名 | Cloud Run環境変数 | ❌ | `codereviewer` |
| DB_PASSWORD | DBパスワード | **Secret Manager** | ✅ `db-password` | `Z+d+cXGMUWYtHLH4vLXH6ud1K8wXbQLltvuPgKtkcWI=` |
| DB_NAME | データベース名 | Cloud Run環境変数 | ❌ | `codereviewer_db` |
| DB_HOST | DBホスト | Cloud Run環境変数 | ❌ | `localhost` |
| DB_PORT | DBポート | Cloud Run環境変数 | ❌ | `5432` |
| CLOUD_SQL_CONNECTION_NAME | Cloud SQL接続名 | Cloud Run環境変数 | ❌ | `sacred-sol-475115-e2:asia-northeast1:codereviewer-db` |
| NEXTAUTH_SECRET | JWT検証用シークレット | **Secret Manager** | ✅ `nextauth-secret` | `fja3h4fkjeflajrfoasdsad1234567890` |
| CORS_ORIGINS | CORS許可オリジン | Cloud Run環境変数 | ❌ | `https://code-review-frontend-351043102261.asia-northeast1.run.app` |
| ENVIRONMENT | 実行環境 | Cloud Run環境変数 | ❌ | `production` |
| **フロントエンド環境変数** |||||
| NEXT_PUBLIC_API_URL | バックエンドAPI URL | Cloud Run環境変数 | ❌ | `https://code-review-backend-351043102261.asia-northeast1.run.app` |
| NEXTAUTH_URL | NextAuth基本URL | Cloud Run環境変数 | ❌ | `https://code-review-frontend-351043102261.asia-northeast1.run.app` |
| NEXTAUTH_SECRET | JWT生成用シークレット | **Secret Manager** | ✅ `nextauth-secret` | `fja3h4fkjeflajrfoasdsad1234567890` |
| GOOGLE_CLIENT_ID | Google OAuth ID | **Secret Manager** | ✅ `google-client-id` | ⚠️ **手動設定必要** |
| GOOGLE_CLIENT_SECRET | Google OAuth Secret | **Secret Manager** | ✅ `google-client-secret` | ⚠️ **手動設定必要** |

### Secret Manager登録状況

#### ✅ 登録済み
```bash
# 確認コマンド
gcloud secrets list

# 登録済みシークレット
- db-password         # データベースパスワード
- nextauth-secret     # NextAuth.js JWTシークレット
```

#### ⚠️ 未登録（手動設定必要）
```bash
# Google OAuth認証情報（Console経由で取得後に登録）
- google-client-id
- google-client-secret
```

### 環境変数設定パターン

#### バックエンド（config.pyによる動的DATABASE_URL生成）
```python
class Settings(BaseSettings):
    # 個別環境変数
    DB_USER: str = Field(default="codereviewer", description="データベースユーザー名")
    DB_PASSWORD: str = Field(..., description="データベースパスワード")  # Secret Manager
    DB_NAME: str = Field(default="codereviewer_db", description="データベース名")
    DB_HOST: str = Field(default="localhost", description="データベースホスト")
    DB_PORT: str = Field(default="5432", description="データベースポート")
    CLOUD_SQL_CONNECTION_NAME: str = Field(default="", description="Cloud SQL接続名")

    @property
    def DATABASE_URL(self) -> str:
        """動的にDATABASE_URLを生成"""
        if self.CLOUD_SQL_CONNECTION_NAME:
            # Cloud Run環境（Unix Socket）
            return f"postgresql+asyncpg://{self.DB_USER}:{self.DB_PASSWORD}@/{self.DB_NAME}?host=/cloudsql/{self.CLOUD_SQL_CONNECTION_NAME}"
        else:
            # ローカル環境（TCP接続）
            return f"postgresql+asyncpg://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
```

#### フロントエンド（NextAuth.jsのGoogle OAuth統合）
```typescript
// app/api/auth/[...nextauth]/route.ts
import GoogleProvider from "next-auth/providers/google";

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,      // Secret Manager
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,  // Secret Manager
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,  // Secret Manager
  // ...
}
```

### 環境変数の重要な仕様

#### backend/app/core/config.py
```python
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # 全てのフィールドは必須（Ellipsis使用）
    APP_NAME: str = Field(..., description="アプリケーション名")
    DATABASE_URL: str = Field(..., description="データベース接続URL")
    NEXTAUTH_SECRET: str = Field(..., description="NextAuth.js JWT検証用シークレット")
    CORS_ORIGINS: str = Field(..., description="CORS許可オリジン（カンマ区切り）")
    ENVIRONMENT: str = Field(..., description="実行環境（development / production）")

    # DEBUGはENVIRONMENTに基づいて自動設定
    DEBUG: bool = False

    @field_validator("DEBUG", mode="before")
    @classmethod
    def set_debug_from_environment(cls, v: bool, info) -> bool:
        """development環境の場合のみTrueに設定"""
        environment = info.data.get("ENVIRONMENT", "production")
        return environment == "development"

    def get_cors_origins_list(self) -> list[str]:
        """CORS_ORIGINSをリストとして取得（カンマ区切り対応）"""
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]
```

**重要ポイント**:
- `Field(..., description="...")`: Ellipsis (`...`) で必須フィールドを明示
- `field_validator`: ENVIRONMENTに基づくDEBUG自動設定
- `get_cors_origins_list()`: 複数オリジン対応

---

## トラブルシューティング

### 1. Architecture Mismatch（最重要）

#### 問題
```
terminated: Application failed to start: failed to load /usr/local/bin/uvicorn: exec format error
```

#### 原因
Mac（ARM64）でビルドしたDockerイメージがCloud Run（AMD64）で実行できない

#### 解決策
```bash
# ビルド時に必ず--platform linux/amd64を指定
docker build --platform linux/amd64 -t <image-name> .
```

### 2. Port Mismatch

#### 問題
- Cloud Runがポート8080をリッスンするが、アプリケーションはポート8000で起動

#### 原因
- Cloud Runのデフォルトポートは8080
- バックエンドのDockerfileとuvicornの起動設定が8000を使用していた

#### 解決策
```dockerfile
# backend/Dockerfile
EXPOSE 8080
ENV PORT=8080
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]
```

### 3. Shell Script Exec Format Error

#### 問題
```
terminated: Application failed to start: failed to load /app/start.sh: exec format error
```

#### 原因
- Dockerfileでechoコマンドを使ってシェルスクリプトを作成していた
- 改行コードやフォーマットの問題でexec format errorが発生

#### 解決策
```dockerfile
# ❌ 悪い例
RUN echo '#!/bin/sh\nuvicorn app.main:app --host 0.0.0.0 --port 8080' > start.sh
CMD ["sh", "start.sh"]

# ✅ 良い例
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]
```

### 4. Pydantic BaseSettings - Type Checker Error

#### 問題
```
Arguments missing for parameters "APP_NAME", "DATABASE_URL", ...
```

#### 原因
- `Field(description="...")` だけではType Checkerが必須フィールドと認識しない
- Ellipsis (`...`) が必要

#### 解決策
```python
# ❌ 悪い例
APP_NAME: str = Field(description="アプリケーション名")

# ✅ 良い例
APP_NAME: str = Field(..., description="アプリケーション名")
```

### 5. CORS Multiple Origins

#### 問題
- 複数のオリジンからのアクセスを許可したい
- 環境変数での設定方法が不明

#### 解決策
```python
# backend/app/core/config.py
class Settings(BaseSettings):
    CORS_ORIGINS: str = Field(..., description="CORS許可オリジン（カンマ区切り）")

    def get_cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]

# backend/app/main.py
from app.core.config import settings

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins_list(),  # リストとして渡す
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

```bash
# 環境変数設定例
CORS_ORIGINS="https://example1.com,https://example2.com,https://example3.com"
```

### 6. Frontend Build Memory Error

#### 問題
```
FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory
```

#### 原因
- Monaco Editorなど大きなライブラリのビルドでメモリ不足
- Node.jsのデフォルトヒープサイズ（約1GB）を超過

#### 解決策
```dockerfile
# frontend/Dockerfile
ENV NODE_OPTIONS="--max-old-space-size=4096"
```

### 7. Docker Authentication Error

#### 問題
```
error getting credentials - err: exec: "docker-credential-gcloud": executable file not found in $PATH
```

#### 原因
- Docker credential helperの設定が正しくない
- gcloudのPATH設定が不十分

#### 解決策
```bash
# 方法1: アクセストークンで直接ログイン
gcloud auth print-access-token | docker login -u oauth2accesstoken --password-stdin https://asia-northeast1-docker.pkg.dev

# 方法2: Docker設定ファイルを修正
# ~/.docker/config.json から credHelpers を一時的に削除
```

### 8. Cloud SQL Connection Timeout（ローカル環境）

#### 問題
```
TimeoutError: Connection timeout
```

#### 原因
- ローカルから外部IPへの直接接続が許可されていない
- ファイアウォールで制限されている

#### 解決策
```bash
# Cloud SQL Proxyを使用（推奨）
gcloud sql proxy --instances=sacred-sol-475115-e2:asia-northeast1:codereviewer-db

# または、承認済みネットワークに追加（本番非推奨）
gcloud sql instances patch codereviewer-db --authorized-networks=<your-ip>
```

### 9. Missing pydantic-settings Package

#### 問題
```
ModuleNotFoundError: No module named 'pydantic_settings'
```

#### 原因
- `pydantic-settings`パッケージがrequirements.txtに含まれていない
- Pydantic v2以降は別パッケージ

#### 解決策
```bash
# requirements.txt に追加
pydantic-settings==2.1.0
```

### 10. Frontend Docker Build超過時間（ARM Mac環境）

#### 問題
- M1/M2 MacでのDockerビルドが17分以上かかる
- `npm run build`のLinting段階で停止

#### 原因
- ARM（Apple Silicon）→ x86_64（Cloud Run）のクロスプラットフォームビルド
- エミュレーションオーバーヘッドが大きい
- 型チェック・リンティングに時間がかかる

#### 解決策

**方法1: 型チェック・リント無効化**
```javascript
// frontend/next.config.ts
const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
}
```

**方法2: 事前ビルド + Dockerfile.prebuilt**
```bash
# ローカルでビルド（ARM）
cd frontend
npm run build

# .dockerignoreを修正（.nextを除外しない）
# # .next (コメントアウト: prebuilt Dockerfileで必要)

# Dockerfile.prebuilt作成
cat > Dockerfile.prebuilt <<EOF
FROM node:18-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
COPY --chown=nextjs:nodejs public ./public
COPY --chown=nextjs:nodejs .next/standalone ./
COPY --chown=nextjs:nodejs .next/static ./.next/static
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["node", "server.js"]
EOF

# 高速ビルド（30秒以内）
docker build -f Dockerfile.prebuilt --platform linux/amd64 \
  -t asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/code-review-frontend:latest .
```

**効果**: 17分 → 30秒に短縮

---

## Terraform化のポイント

### 1. リソース定義の順序

Terraformでは依存関係を明示的に定義する必要があります：

```hcl
# 1. プロジェクトとAPIの有効化
resource "google_project_service" "required_apis" {
  for_each = toset([
    "compute.googleapis.com",
    "sqladmin.googleapis.com",
    "run.googleapis.com",
    "artifactregistry.googleapis.com",
    "secretmanager.googleapis.com",
  ])
  service = each.key
}

# 2. Cloud SQL
resource "google_sql_database_instance" "main" {
  name             = "codereviewer-db"
  database_version = "POSTGRES_15"
  region           = var.region

  settings {
    tier = "db-f1-micro"
    database_flags {
      name  = "max_connections"
      value = "100"
    }
  }

  depends_on = [google_project_service.required_apis]
}

# 3. Artifact Registry
resource "google_artifact_registry_repository" "main" {
  location      = var.region
  repository_id = "code-review-demo"
  format        = "DOCKER"

  depends_on = [google_project_service.required_apis]
}

# 4. Cloud Run
resource "google_cloud_run_service" "backend" {
  name     = "code-review-backend"
  location = var.region

  template {
    spec {
      containers {
        image = "${var.region}-docker.pkg.dev/${var.project_id}/code-review-demo/backend:latest"
        ports {
          container_port = 8080
        }
        resources {
          limits = {
            memory = "512Mi"
          }
        }
        env {
          name  = "DATABASE_URL"
          value = "postgresql+asyncpg://codereviewer:${random_password.db_password.result}@/codereviewer_db?host=/cloudsql/${google_sql_database_instance.main.connection_name}"
        }
      }
    }

    metadata {
      annotations = {
        "run.googleapis.com/cloudsql-instances" = google_sql_database_instance.main.connection_name
      }
    }
  }

  depends_on = [
    google_sql_database_instance.main,
    google_artifact_registry_repository.main,
  ]
}
```

### 2. シークレット管理

本番環境では環境変数を直接Cloud Runに設定せず、Secret Managerを使用：

```hcl
# Secret Manager シークレット作成
resource "google_secret_manager_secret" "db_password" {
  secret_id = "db-password"

  replication {
    automatic = true
  }
}

resource "google_secret_manager_secret_version" "db_password" {
  secret      = google_secret_manager_secret.db_password.id
  secret_data = random_password.db_password.result
}

# Cloud RunでSecret Managerを参照
resource "google_cloud_run_service" "backend" {
  # ...
  template {
    spec {
      containers {
        env {
          name = "DB_PASSWORD"
          value_from {
            secret_key_ref {
              name = google_secret_manager_secret.db_password.secret_id
              key  = "latest"
            }
          }
        }
      }
    }
  }
}
```

### 3. パスワード生成

```hcl
resource "random_password" "db_password" {
  length  = 32
  special = true
}

resource "random_password" "nextauth_secret" {
  length  = 32
  special = true
}
```

### 4. 変数定義

```hcl
# variables.tf
variable "project_id" {
  description = "GCP Project ID"
  type        = string
  default     = "sacred-sol-475115-e2"
}

variable "region" {
  description = "GCP Region"
  type        = string
  default     = "asia-northeast1"
}

variable "zone" {
  description = "GCP Zone"
  type        = string
  default     = "asia-northeast1-a"
}

variable "db_tier" {
  description = "Cloud SQL tier"
  type        = string
  default     = "db-f1-micro"
}

variable "cloud_run_memory" {
  description = "Cloud Run memory limit"
  type        = string
  default     = "512Mi"
}
```

### 5. 出力値

```hcl
# outputs.tf
output "backend_url" {
  description = "Backend Cloud Run URL"
  value       = google_cloud_run_service.backend.status[0].url
}

output "frontend_url" {
  description = "Frontend Cloud Run URL"
  value       = google_cloud_run_service.frontend.status[0].url
}

output "db_connection_name" {
  description = "Cloud SQL connection name"
  value       = google_sql_database_instance.main.connection_name
}

output "db_ip" {
  description = "Cloud SQL external IP"
  value       = google_sql_database_instance.main.ip_address[0].ip_address
  sensitive   = true
}
```

### 6. 注意点

#### Cloud Run URL の動的参照
- Cloud RunサービスのURLは動的に生成される
- フロントエンド → バックエンドのURL参照には`depends_on`と出力値を使用
- または、カスタムドメインを使用

#### Docker イメージの事前ビルド
- Terraformはイメージのビルドを行わない
- CI/CDパイプラインで事前にビルド・プッシュが必要

```bash
# Terraform実行前に実行
docker build --platform linux/amd64 -t <image-url> .
docker push <image-url>
terraform apply
```

#### Cloud SQL の削除保護
```hcl
resource "google_sql_database_instance" "main" {
  deletion_protection = true  # 本番環境では必須
}
```

#### IAMポリシー
```hcl
# Cloud Run Invoker権限（パブリックアクセス）
resource "google_cloud_run_service_iam_member" "public_access" {
  service  = google_cloud_run_service.backend.name
  location = google_cloud_run_service.backend.location
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# Cloud SQL Client権限
resource "google_project_iam_member" "cloudsql_client" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = "serviceAccount:${google_service_account.cloud_run.email}"
}
```

---

## セキュリティチェックリスト

### 本番環境への移行前に確認

- [ ] Secret Managerへシークレットを移行
- [ ] 環境変数から機密情報を削除
- [ ] Cloud SQL削除保護を有効化
- [ ] IAMロールを最小権限の原則で設定
- [ ] Cloud Armor（WAF）の設定を検討
- [ ] VPCネットワークの設定
- [ ] Cloud SQLプライベートIPの使用
- [ ] カスタムドメイン + Cloud Load Balancerの設定
- [ ] SSL/TLS証明書の設定
- [ ] Cloud Logging & Monitoringの設定
- [ ] バックアップポリシーの設定
- [ ] 災害復旧計画の策定

---

## 付録

### 実際に使用したコマンド履歴

```bash
# プロジェクト設定
gcloud config set project sacred-sol-475115-e2
gcloud config set compute/region asia-northeast1
gcloud config set compute/zone asia-northeast1-a

# API有効化
gcloud services enable compute.googleapis.com sqladmin.googleapis.com run.googleapis.com artifactregistry.googleapis.com

# Cloud SQL作成
gcloud sql instances create codereviewer-db \
  --database-version=POSTGRES_15 \
  --tier=db-f1-micro \
  --region=asia-northeast1 \
  --root-password=$(openssl rand -base64 32) \
  --database-flags=max_connections=100

# データベース作成
gcloud sql databases create codereviewer_db --instance=codereviewer-db

# ユーザー作成
gcloud sql users create codereviewer \
  --instance=codereviewer-db \
  --password="Z+d+cXGMUWYtHLH4vLXH6ud1K8wXbQLltvuPgKtkcWI="

# Artifact Registry作成
gcloud artifacts repositories create code-review-demo \
  --repository-format=docker \
  --location=asia-northeast1

# Docker認証
gcloud auth configure-docker asia-northeast1-docker.pkg.dev

# バックエンドビルド
cd backend
docker build --platform linux/amd64 \
  -t asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/backend:latest .
docker push asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/backend:latest

# フロントエンドビルド
cd ../frontend
docker build --platform linux/amd64 \
  -t asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/frontend:latest .
docker push asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/frontend:latest

# バックエンドデプロイ
gcloud run deploy code-review-backend \
  --image=asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/backend:latest \
  --platform=managed \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --add-cloudsql-instances=sacred-sol-475115-e2:asia-northeast1:codereviewer-db \
  --set-env-vars="APP_NAME=Code Review Demo,DATABASE_URL=postgresql+asyncpg://codereviewer:Z+d+cXGMUWYtHLH4vLXH6ud1K8wXbQLltvuPgKtkcWI=@/codereviewer_db?host=/cloudsql/sacred-sol-475115-e2:asia-northeast1:codereviewer-db,CORS_ORIGINS=https://code-review-frontend-110956766371.asia-northeast1.run.app,NEXTAUTH_SECRET=NDmmNqYk/sRApLjaqgSK+F/sOv1EEKakBRqOYcxD2VU=,ENVIRONMENT=production" \
  --memory=512Mi \
  --timeout=300 \
  --port=8080

# フロントエンドデプロイ
gcloud run deploy code-review-frontend \
  --image=asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/frontend:latest \
  --platform=managed \
  --region=asia-northeast1 \
  --allow-unauthenticated \
  --set-env-vars="NEXTAUTH_URL=https://code-review-frontend-110956766371.asia-northeast1.run.app,NEXTAUTH_SECRET=NDmmNqYk/sRApLjaqgSK+F/sOv1EEKakBRqOYcxD2VU=,NEXT_PUBLIC_BACKEND_URL=https://code-review-backend-110956766371.asia-northeast1.run.app" \
  --memory=512Mi \
  --timeout=300 \
  --port=3000

# ログ確認
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=code-review-backend" --limit=10

# 接続確認
curl https://code-review-backend-110956766371.asia-northeast1.run.app/
curl -I https://code-review-frontend-110956766371.asia-northeast1.run.app/
```

### リソース削除コマンド（注意）

```bash
# ⚠️ 警告: 以下のコマンドは全てのリソースを削除します

# Cloud Runサービス削除
gcloud run services delete code-review-backend --region=asia-northeast1
gcloud run services delete code-review-frontend --region=asia-northeast1

# Cloud SQLインスタンス削除
gcloud sql instances delete codereviewer-db

# Artifact Registryリポジトリ削除
gcloud artifacts repositories delete code-review-demo --location=asia-northeast1

# イメージ削除
gcloud artifacts docker images delete \
  asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/backend:latest
gcloud artifacts docker images delete \
  asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/frontend:latest
```

---

## Secret Manager設定

### 登録済みシークレット
```bash
# データベースパスワード
echo -n "Z+d+cXGMUWYtHLH4vLXH6ud1K8wXbQLltvuPgKtkcWI=" | gcloud secrets create db-password --data-file=-

# NextAuth.jsシークレット
echo -n "fja3h4fkjeflajrfoasdsad1234567890" | gcloud secrets create nextauth-secret --data-file=-

# Google OAuth（手動設定必要）
# ⚠️ 重要: これらの値が未設定の場合、400エラーが発生します
#
# 設定方法:
# 1. Google Cloud Console → APIs & Services → Credentials
# 2. "CREATE CREDENTIALS" → "OAuth client ID"
# 3. Application type: "Web application"
# 4. Authorized JavaScript origins:
#    https://code-review-frontend-gch4wwx7ra-an.a.run.app
# 5. Authorized redirect URIs:
#    - https://code-review-frontend-351043102261.asia-northeast1.run.app/api/auth/callback/google
# 5. 作成後、Client IDとClient Secretをコピー
# 6. Secret Managerに登録:
echo -n "YOUR_GOOGLE_CLIENT_ID" | gcloud secrets create google-client-id --data-file=-
echo -n "YOUR_GOOGLE_CLIENT_SECRET" | gcloud secrets create google-client-secret --data-file=-
```

### IAM権限設定
```bash
# Cloud RunサービスアカウントにSecret Managerアクセス権限付与
gcloud projects add-iam-policy-binding sacred-sol-475115-e2 \
  --member="serviceAccount:110956766371-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### Cloud Runデプロイコマンド（Secret Manager統合版）

#### バックエンド
```bash
gcloud run deploy code-review-backend \
  --image asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/code-review-backend:latest \
  --region asia-northeast1 \
  --platform managed \
  --allow-unauthenticated \
  --add-cloudsql-instances sacred-sol-475115-e2:asia-northeast1:codereviewer-db \
  --set-env-vars APP_NAME="Code Review Backend" \
  --set-env-vars DB_USER=codereviewer \
  --set-env-vars DB_NAME=codereviewer_db \
  --set-env-vars DB_HOST=localhost \
  --set-env-vars DB_PORT=5432 \
  --set-env-vars CLOUD_SQL_CONNECTION_NAME="sacred-sol-475115-e2:asia-northeast1:codereviewer-db" \
  --set-env-vars CORS_ORIGINS="https://code-review-frontend-351043102261.asia-northeast1.run.app" \
  --set-env-vars ENVIRONMENT="production" \
  --set-secrets DB_PASSWORD=db-password:latest,NEXTAUTH_SECRET=nextauth-secret:latest \
  --memory 512Mi \
  --cpu 1 \
  --timeout 300 \
  --max-instances 10 \
  --min-instances 0
```

#### フロントエンド
```bash
gcloud run deploy code-review-frontend \
  --image asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/code-review-frontend:latest \
  --region asia-northeast1 \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars NEXT_PUBLIC_API_URL="https://code-review-backend-351043102261.asia-northeast1.run.app" \
  --set-env-vars NEXTAUTH_URL="https://code-review-frontend-351043102261.asia-northeast1.run.app" \
  --set-secrets NEXTAUTH_SECRET=nextauth-secret:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-client-secret:latest \
  --memory 512Mi \
  --cpu 1 \
  --timeout 300 \
  --max-instances 10 \
  --min-instances 0
```

---

## まとめ

このドキュメントは実際のデプロイで遭遇した問題と解決策をまとめたものです。Terraform化する際は、以下のポイントに注意してください：

1. **プラットフォーム互換性**: 必ず`--platform linux/amd64`でビルド
2. **ポート設定**: バックエンドは8080、フロントエンドは3000
3. **環境変数**: `Field(..., description="...")`パターンを使用
4. **シークレット管理**: Secret Managerを活用
5. **依存関係**: Terraformのdepends_onを明示的に設定
6. **セキュリティ**: 削除保護、IAMロール、Secret Managerの適切な使用

---

## 11. Google OAuth認証400エラーのトラブルシューティング

### 症状
ログインボタンをクリックすると「400. エラーが発生しました。」と表示される

### 原因
Google OAuth認証情報（Client ID/Secret）がSecret Managerに未登録

### 解決手順

#### ステップ1: 問題の確認
```bash
# Secret Managerの状態確認
gcloud secrets list --format="table(name)"

# 期待される出力に以下が含まれていなければ問題:
# - google-client-id
# - google-client-secret
```

#### ステップ2: OAuth認証情報の作成
1. Google Cloud Console にアクセス:
   ```
   https://console.cloud.google.com/apis/credentials?project=sacred-sol-475115-e2
   ```

2. 「認証情報を作成」→「OAuth クライアント ID」を選択

3. 設定内容:
   - アプリケーションの種類: `ウェブアプリケーション`
   - 名前: `code-review-demo`
   - 承認済みの JavaScript 生成元:
     ```
     https://code-review-frontend-gch4wwx7ra-an.a.run.app
     ```
   - 承認済みのリダイレクトURI:
     ```
     https://code-review-frontend-gch4wwx7ra-an.a.run.app/api/auth/callback/google
     ```

4. 「作成」をクリックしてClient IDとClient Secretを取得

#### ステップ3: 自動設定スクリプトの実行
```bash
# 設定スクリプトを実行
cd /Users/yuki-mac/claude-code/code-review-demo
./setup-oauth.sh

# スクリプトが存在しない場合は手動で実行:
# Client IDを登録
echo -n "YOUR_CLIENT_ID" | gcloud secrets create google-client-id --data-file=-

# Client Secretを登録
echo -n "YOUR_CLIENT_SECRET" | gcloud secrets create google-client-secret --data-file=-

# Cloud Runサービスを再デプロイ
gcloud run deploy code-review-frontend \
  --image asia-northeast1-docker.pkg.dev/sacred-sol-475115-e2/code-review-demo/code-review-frontend:latest \
  --region asia-northeast1 \
  --set-secrets GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-client-secret:latest
```

#### ステップ4: 動作確認
```bash
# サービスの環境変数確認
gcloud run services describe code-review-frontend \
  --region=asia-northeast1 \
  --format="value(spec.template.spec.containers[0].env[].name)" | grep GOOGLE

# ログイン機能のテスト
# 1. https://code-review-frontend-gch4wwx7ra-an.a.run.app にアクセス
# 2. 「ログイン」ボタンをクリック
# 3. Googleアカウントでログイン成功を確認
```

### よくある問題と対処法

| エラー | 原因 | 解決策 |
|--------|------|--------|
| 400 Bad Request | OAuth認証情報未設定 | setup-oauth.shを実行 |
| redirect_uri_mismatch | リダイレクトURI不一致 | Google Console で正確なURLを設定 |
| Invalid client | Client ID/Secret不正 | Secret Managerの値を確認・更新 |
| 403 CSRF Token | CSRF保護の問題 | middleware.tsで__Host-プレフィックスを削除 |

---

**作成日**: 2025-11-03
**最終更新**: 2025-11-04（環境変数管理の整理、OAuth 400エラー対処法追加）
**バージョン**: 1.3
