# インフラ仕様書

## 📋 目次

- [概要](#概要)
- [GCP構成](#gcp構成)
- [Cloud SQL](#cloud-sql)
- [Cloud Run](#cloud-run)
- [Secret Manager](#secret-manager)
- [Terraform](#terraform)
- [OpenAI API設定](#openai-api設定)
- [コスト試算](#コスト試算)

---

## 🎯 概要

本アプリケーションはGCP（Google Cloud Platform）上でサーバーレスアーキテクチャを採用し、最小限のコストで運用できる構成を実現しています。

### 基本情報

| 項目 | 値 |
|-----|---|
| **GCPプロジェクトID** | code-review-demo-x7k9m |
| **リージョン** | asia-northeast1（東京） |
| **環境** | dev（prodディレクトリ対応可能） |

---

## ☁️ GCP構成

### 使用サービス

| サービス | 用途 | 想定コスト/月 |
|---------|------|------------|
| **Cloud Run** | フロントエンド・バックエンドホスティング | ¥1,500-3,000 |
| **Cloud SQL** | PostgreSQLデータベース | ¥1,000-2,000 |
| **Secret Manager** | APIキー・パスワード管理 | ¥150 |
| **Cloud Storage** | 静的アセット（将来用） | ¥30 |

---

## 🗄 Cloud SQL

### 基本設定

| 設定項目 | 値 | 理由 |
|---------|---|------|
| **バージョン** | PostgreSQL 15 | 最新安定版 |
| **tier** | db-f1-micro | 最小スペック（0.6GB RAM）、500行程度で十分 |
| **disk_size** | 10GB | 最小容量 |
| **disk_type** | PD-SSD | 高速SSD |
| **ipv4_enabled** | true | Public IP有効 |
| **backup_enabled** | true | 自動バックアップ有効（GCP無料枠内） |
| **backup_retention** | 7日 | デフォルト |
| **point_in_time_recovery** | false | デモ版はスキップ |

### データベース情報

| 項目 | 値 |
|-----|---|
| **database_name** | code_review_db |
| **user_name** | app_user |
| **password** | Secret Managerから取得（自動生成） |

### ネットワーク設定

- **接続方式**: Public IP + 許可IP
- **authorized_networks**: Cloud RunのIP範囲
- **理由**: デモ用途として最適、設定簡単、コスト追加なし、ローカルからデバッグ可能
- **本番環境**: Private IP + VPC（将来実装予定）

---

## 🚀 Cloud Run

### Backend（FastAPI）

| 設定項目 | 値 |
|---------|---|
| **image** | gcr.io/code-review-demo-x7k9m/backend:latest |
| **port** | 8000 |
| **cpu** | 1 |
| **memory** | 1Gi |
| **max_instances** | 10 |
| **min_instances** | 0（コールドスタート許容） |
| **timeout** | 300s（5分） |

**環境変数**:
- `DATABASE_URL`: Cloud SQL接続情報（自動生成）
- `OPENAI_API_KEY`: Secret Managerから取得

**コールドスタート時間**: 1-3秒（最後のリクエストから15分以上経過時）

---

### Frontend（Next.js）

| 設定項目 | 値 |
|---------|---|
| **image** | gcr.io/code-review-demo-x7k9m/frontend:latest |
| **port** | 3000 |
| **cpu** | 1 |
| **memory** | 512Mi |
| **max_instances** | 10 |
| **min_instances** | 0（コールドスタート許容） |
| **timeout** | 300s（5分） |

**環境変数**:
- `NEXTAUTH_SECRET`: Secret Managerから取得
- `NEXTAUTH_URL`: Cloud RunのURL（自動設定）
- `BACKEND_URL`: BackendのCloud Run URL（自動設定）

**コールドスタート時間**: 2-5秒（最後のリクエストから15分以上経過時）

---

## 🔐 Secret Manager

### 管理する秘密情報

| シークレット名 | 説明 |
|-------------|------|
| **openai-api-key** | OpenAI APIキー（取得済み） |
| **nextauth-secret** | dev-secret-key-12345（デバッグ用固定値） |
| **database-password** | PostgreSQLパスワード（自動生成） |

**アクセス権限**: Cloud Runサービスアカウントからのみアクセス可能

---

## 🏗 Terraform

### ディレクトリ構成

```
project-root/
├── terraform/
│   ├── modules/
│   │   ├── cloud_run/
│   │   │   ├── main.tf
│   │   │   ├── variables.tf
│   │   │   └── outputs.tf
│   │   ├── cloud_sql/
│   │   │   ├── main.tf
│   │   │   ├── variables.tf
│   │   │   └── outputs.tf
│   │   └── secret_manager/
│   │       ├── main.tf
│   │       ├── variables.tf
│   │       └── outputs.tf
│   │
│   ├── environments/
│   │   ├── dev/
│   │   │   ├── main.tf
│   │   │   ├── variables.tf
│   │   │   ├── terraform.tfvars
│   │   │   ├── outputs.tf
│   │   │   └── backend.tf
│   │   │
│   │   └── prod/          (将来追加、今回は未作成)
│   │
│   └── README.md
```

**構成のメリット**:
- モジュール化により各リソースを独立管理
- 環境分離（dev/prod）
- 環境追加が容易

---

### 実行手順

#### 初期セットアップ
1. GCP Projectを手動作成
2. 必要なAPIを有効化:
   - Cloud SQL Admin API
   - Cloud Run API
   - Secret Manager API
   - Cloud Resource Manager API
3. Terraformインストール
4. GCP CLI認証

#### デプロイ
```bash
cd terraform/environments/dev
terraform init
terraform plan
terraform apply
```

**注意**: 手動作成したGCP Projectは後からTerraform管理下に置くことも可能（terraform import）

---

## 🤖 OpenAI API設定

### 取得完了事項
- ✅ OpenAIアカウント作成済み
- ✅ API Key取得済み
- ✅ 支払い方法登録済み
- ✅ Usage Limit設定完了

### Usage Limit

| 設定項目 | 値 | 理由 |
|---------|---|------|
| **Hard limit** | $10 | デモアプリとして十分、予期せぬ高額請求を防ぐ |
| **Soft limit** | $5 | 早めの警告で使いすぎを防ぐ |
| **Email alerts** | 有効 | 使用量の通知 |

### コスト試算（GPT-4o）

| 用途 | トークン数 | コスト/回 | 100回の合計 |
|-----|-----------|---------|-----------|
| コードレビュー（中） | 入力: 1,000、出力: 500 | $0.015 | $1.50 |
| コードレビュー（大） | 入力: 3,000、出力: 1,500 | $0.045 | $4.50 |

**月間想定**: 100リクエスト → $1.50-4.50（¥225-675）

### アプリ側での安全対策
- `max_tokens`設定（例: 2000トークン）
- レート制限（1ユーザーあたり10リクエスト/日）
- エラーハンドリング（Limit到達時のメッセージ）

---

## 💰 コスト試算

### GCP無料トライアル
- **特典**: $300のクレジット（90日間有効）
- **適用範囲**: 全てのGCPサービス
- **条件**: クレジットカード登録必要（自動課金なし）

### 3ヶ月稼働時のコスト

| リソース | 月額コスト | 3ヶ月合計 |
|---------|-----------|----------|
| Cloud Run（Frontend） | ¥500-1,000 | ¥1,500-3,000 |
| Cloud Run（Backend） | ¥1,000-2,000 | ¥3,000-6,000 |
| Cloud SQL（db-f1-micro） | ¥1,000-2,000 | ¥3,000-6,000 |
| Cloud SQLバックアップ | ¥200-300 | ¥600-900 |
| Secret Manager | ¥150 | ¥450 |
| Cloud Storage | ¥30 | ¥90 |
| OpenAI API | ¥1,000-3,000 | ¥3,000-9,000 |
| **合計** | **¥3,880-8,480** | **¥11,640-25,440** |

**結論**: $300クレジット（約¥45,000）で3ヶ月の稼働コストは十分カバー可能

---

## 📝 補足事項

### 将来の拡張予定
- Private IP + VPCによるセキュア接続
- prod環境の追加
- Point-in-Time Recovery（PITR）の有効化
- Read Replicaによる負荷分散
- Cloud CDNによる静的コンテンツ配信最適化
