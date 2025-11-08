# Backend Scripts

このディレクトリには、バックエンドのデプロイとデータベースマイグレーション用のスクリプトが含まれています。

## 📜 スクリプト一覧

### docker-entrypoint.sh

**用途**: Dockerコンテナ起動時のエントリーポイント（Cloud Run用）

**使用方法**: Dockerfileから自動的に呼び出されます（手動実行不要）

**動作**:
1. 環境変数の確認・表示（デバッグ用）
2. Cloud SQL Unix Socket接続の確認
3. FastAPIサーバー起動（Uvicorn）

**特徴**:
- マイグレーションは実行しない（デプロイ時に別途実行）
- ポート8080でリッスン（Cloud Runデフォルト）
- アクセスログ有効化

---

### deploy_backend.sh

**用途**: バックエンドの完全デプロイ（マイグレーション → ビルド → デプロイ）

**使用方法**:
```bash
cd backend
./scripts/deploy_backend.sh
```

**動作**:
1. データベースマイグレーション実行（`run_migration.sh`を呼び出し）
2. Dockerイメージビルド（Cloud Build、e2-highcpu-8マシン）
3. Cloud Runデプロイ（`service.yaml`使用）

**特徴**:
- エラー時は自動的に中止（マイグレーション失敗→デプロイ中止）
- Cloud Buildによる高速ビルド
- service.yaml方式で環境変数を一元管理

---

### run_migration.sh

**用途**: データベースマイグレーション専用

**前提条件**:
1. Cloud SQL Proxyが起動していること（ポート5433）
2. `DB_PASSWORD`環境変数が設定されていること
3. Python仮想環境がセットアップされていること

**使用方法**:
```bash
# DB_PASSWORDをSecret Managerから取得
export DB_PASSWORD=$(gcloud secrets versions access latest --secret=db-password)

# Cloud SQL Proxy起動（別ターミナル）
/tmp/cloud-sql-proxy sacred-sol-475115-e2:asia-northeast1:codereviewer-db --port 5433 --gcloud-auth

# マイグレーション実行
cd backend
./scripts/run_migration.sh
```

**動作**:
1. `DB_PASSWORD`環境変数の存在確認
2. Cloud SQL Proxyの起動確認（ポート5433）
3. Python仮想環境のアクティベート
4. 現在のマイグレーション状態を確認
5. 最新版でない場合、`alembic upgrade head`を実行
6. マイグレーション後の状態を表示

**セキュリティ**:
- DB_PASSWORDはスクリプト内にハードコードせず、環境変数から取得
- Secret Managerから安全に取得することを推奨

---

### run_migration_cloud_sql.sh

**用途**: Cloud SQL Proxyの自動起動を含むマイグレーション

**使用方法**:
```bash
export DB_PASSWORD=$(gcloud secrets versions access latest --secret=db-password)
cd backend
./scripts/run_migration_cloud_sql.sh
```

**動作**:
- Cloud SQL Proxyが起動していない場合は自動起動
- マイグレーション実行
- 完了後、Cloud SQL Proxyを自動停止（このスクリプトで起動した場合のみ）

---

### verify_cloud_sql_tables.sh

**用途**: Cloud SQLデータベースのテーブル確認

**使用方法**:
```bash
export DB_PASSWORD=$(gcloud secrets versions access latest --secret=db-password)
cd backend
./scripts/verify_cloud_sql_tables.sh
```

**動作**:
- Cloud SQL Proxyを起動（必要な場合）
- psqlでデータベースに接続
- テーブル一覧を表示

---

## 🚀 推奨デプロイフロー

**通常のデプロイ**:
```bash
cd backend
./scripts/deploy_backend.sh
```

**マイグレーションのみ**:
```bash
export DB_PASSWORD=$(gcloud secrets versions access latest --secret=db-password)
cd backend
./scripts/run_migration.sh
```

**テーブル確認**:
```bash
export DB_PASSWORD=$(gcloud secrets versions access latest --secret=db-password)
cd backend
./scripts/verify_cloud_sql_tables.sh
```

---

## ⚠️ 重要な変更点（Phase 17）

**以前**: docker-entrypoint.shでコールドスタート時に毎回マイグレーションをチェック・実行
- コールドスタート時間が長い（15-30秒）
- 不要なデータベース接続

**現在**: デプロイ時にのみマイグレーションを実行
- コールドスタート時間が短縮（3-5秒）
- マイグレーションとアプリケーション起動を分離
- デプロイの安全性向上（マイグレーション失敗時はデプロイ中止）

---

## 🔐 セキュリティ注意事項

**DB_PASSWORD管理**:
- スクリプト内にDB_PASSWORDをハードコードしないこと
- 必ずSecret Managerから取得して環境変数に設定
- スクリプト実行前に以下を実行:
  ```bash
  export DB_PASSWORD=$(gcloud secrets versions access latest --secret=db-password)
  ```
