# Backend Scripts

## run_migration.sh

データベースマイグレーション専用スクリプト。Cloud SQL Proxy経由で本番データベースにマイグレーションを実行します。

### 前提条件

1. Cloud SQL Proxyが起動していること
2. Python仮想環境がセットアップされていること
3. Alembicマイグレーションファイルが最新であること

### 使用方法

```bash
# 1. Cloud SQL Proxyを起動（別ターミナル）
/tmp/cloud-sql-proxy sacred-sol-475115-e2:asia-northeast1:codereviewer-db --port 5433 --gcloud-auth

# 2. マイグレーションスクリプトを実行
cd /Users/yuki-mac/claude-code/code-review-demo/backend
./scripts/run_migration.sh
```

### スクリプトの動作

1. Cloud SQL Proxyの起動確認（ポート5433）
2. Python仮想環境のアクティベート
3. 現在のマイグレーション状態を確認
4. 最新版でない場合、`alembic upgrade head`を実行
5. マイグレーション後の状態を表示

### エラーハンドリング

- Cloud SQL Proxyが起動していない場合、エラーメッセージと起動コマンドを表示して終了
- マイグレーションが失敗した場合、終了コード1で終了
- データベースが既に最新版の場合、スキップして終了コード0で正常終了

### デプロイフローでの使用

このスクリプトは`deploy.sh`から自動的に呼び出されます：

```bash
./deploy.sh
# ↓
# 1. Cloud SQL Proxy起動確認
# 2. run_migration.sh実行（マイグレーション）
# 3. Dockerイメージビルド
# 4. Cloud Runデプロイ
```

マイグレーションが失敗した場合、デプロイは中止されます。

### 重要な変更点（Phase 17）

**以前**: docker-entrypoint.shでコールドスタート時に毎回マイグレーションをチェック・実行
- コールドスタート時間が長い（15-30秒）
- 不要なデータベース接続

**現在**: デプロイ時にのみマイグレーションを実行
- コールドスタート時間が短縮（3-5秒）
- マイグレーションとアプリケーション起動を分離
- デプロイの安全性向上（マイグレーション失敗時はデプロイ中止）
