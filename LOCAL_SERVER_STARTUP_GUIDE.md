# ローカルサーバー起動ガイド

## 概要

このガイドでは、Code Review Demoアプリケーションの3つのコンポーネントを起動する手順を説明します：

1. PostgreSQL（Docker Compose）
2. バックエンド（FastAPI）
3. フロントエンド（Next.js）

## 前提条件

- Docker Desktopがインストールされ、起動している
- Node.js 18+がインストールされている
- Python 3.11+がインストールされている

## 起動確認済み

3つのサーバーすべてが正常に起動・検証されています：

- ✅ PostgreSQL: ポート5432で起動中（正常）
- ✅ バックエンド: http://localhost:8000 で起動中
- ✅ フロントエンド: http://localhost:3000 で起動中

---

## ステップ1: PostgreSQL（Docker Compose）

### PostgreSQLコンテナの起動

```bash
cd /Users/yuki-mac/claude-code/code-review-demo
docker compose up -d
```

### PostgreSQLの起動確認

```bash
# コンテナステータスの確認
docker compose ps

# 期待される出力:
# NAME              IMAGE                COMMAND                  SERVICE    CREATED         STATUS                   PORTS
# codereviewer_db   postgres:15-alpine   "docker-entrypoint.s…"   postgres   X seconds ago   Up X seconds (healthy)   0.0.0.0:5432->5432/tcp
```

### PostgreSQLログの確認

```bash
docker compose logs postgres
```

### データベース接続テスト

```bash
# PostgreSQLバージョンの確認
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "SELECT version();"

# テーブル一覧（Phase 1では空）
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "\dt"
```

### PostgreSQLの停止（必要に応じて）

```bash
docker compose down
```

---

## ステップ2: バックエンド（FastAPI）

### 仮想環境の作成（初回のみ）

```bash
cd /Users/yuki-mac/claude-code/code-review-demo/backend

# 仮想環境の作成
python3 -m venv venv

# 仮想環境の有効化
source venv/bin/activate

# 依存関係のインストール
pip install --upgrade pip
pip install -r requirements.txt
```

### バックエンドサーバーの起動

**ターミナル1（バックエンド）：**

```bash
cd /Users/yuki-mac/claude-code/code-review-demo/backend

# 仮想環境の有効化
source venv/bin/activate

# 自動リロード付きでFastAPIサーバーを起動
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

期待される出力:

```
INFO:     Will watch for changes in these directories: ['/Users/yuki-mac/claude-code/code-review-demo/backend']
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [XXXXX] using WatchFiles
INFO:     Started server process [XXXXX]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
```

### バックエンドの起動確認

新しいターミナルを開いて実行：

```bash
# ルートエンドポイントのテスト
curl http://localhost:8000/

# 期待される出力:
# {"message":"Code Review Demo API","status":"ok","version":"0.1.0"}

# ヘルスチェックエンドポイントのテスト
curl http://localhost:8000/health

# 期待される出力:
# {"status":"healthy"}
```

またはブラウザでアクセス：
- http://localhost:8000/ - ルートエンドポイント
- http://localhost:8000/docs - インタラクティブAPIドキュメント（Swagger UI）
- http://localhost:8000/redoc - 代替APIドキュメント（ReDoc）

---

## ステップ3: フロントエンド（Next.js）

### 依存関係のインストール（初回のみ）

```bash
cd /Users/yuki-mac/claude-code/code-review-demo/frontend
npm install
```

### フロントエンドサーバーの起動

**ターミナル2（フロントエンド）：**

```bash
cd /Users/yuki-mac/claude-code/code-review-demo/frontend

# Next.js開発サーバーの起動
npm run dev
```

期待される出力:

```
> frontend@0.1.0 dev
> next dev

   ▲ Next.js 15.5.4
   - Local:        http://localhost:3000
   - Network:      http://192.168.1.4:3000

 ✓ Starting...
 ✓ Ready in 2.4s
```

### フロントエンドの起動確認

ブラウザで以下にアクセス：

**http://localhost:3000**

以下のように表示されるはずです：

```
Code Review Demo - 開発環境セットアップ完了

Phase 1: 開発環境セットアップが完了しました。

• Next.js 15.5.4
• React 19.2.0
• TypeScript 5.9.3
```

またはcurlでテスト：

```bash
curl http://localhost:3000
```

---

## まとめ: すべてのサーバーが起動中

3つのコンポーネントすべてが起動すると、以下の状態になります：

| コンポーネント | URL                     | ステータス |
|--------------|-------------------------|----------|
| PostgreSQL   | localhost:5432          | ✅ 起動中（正常） |
| バックエンド   | http://localhost:8000   | ✅ 起動中 |
| フロントエンド | http://localhost:3000   | ✅ 起動中 |

---

## マルチターミナル起動手順

すべてのサーバーを起動するには、**3つの別々のターミナル**を使用します：

### ターミナル1: PostgreSQL

```bash
cd /Users/yuki-mac/claude-code/code-review-demo
docker compose up -d
# バックグラウンドで実行されるため、このターミナルは閉じてOK
```

### ターミナル2: バックエンド

```bash
cd /Users/yuki-mac/claude-code/code-review-demo/backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
# このターミナルは開いたままにする
```

### ターミナル3: フロントエンド

```bash
cd /Users/yuki-mac/claude-code/code-review-demo/frontend
npm run dev
# このターミナルは開いたままにする
```

---

## トラブルシューティング

### ポートが既に使用中

「port already in use」エラーが表示される場合：

```bash
# ポート5432を使用しているプロセスを確認（PostgreSQL）
lsof -i :5432

# ポート8000を使用しているプロセスを確認（バックエンド）
lsof -i :8000

# ポート3000を使用しているプロセスを確認（フロントエンド）
lsof -i :3000

# ポートを使用しているプロセスを停止（必要に応じて）
kill -9 <PID>
```

### PostgreSQL接続エラー

バックエンドがPostgreSQLに接続できない場合：

1. PostgreSQLが起動しているか確認：
   ```bash
   docker compose ps
   ```

2. PostgreSQLログを確認：
   ```bash
   docker compose logs postgres
   ```

3. PostgreSQLを再起動：
   ```bash
   docker compose restart postgres
   ```

### バックエンド依存関係エラー

依存関係が見つからない場合：

```bash
cd /Users/yuki-mac/claude-code/code-review-demo/backend
source venv/bin/activate
pip install -r requirements.txt
```

### フロントエンド依存関係エラー

モジュールが見つからない場合：

```bash
cd /Users/yuki-mac/claude-code/code-review-demo/frontend
rm -rf node_modules package-lock.json
npm install
```

---

## すべてのサーバーの停止

### フロントエンドの停止

ターミナル3（フロントエンド）で: **Ctrl + C**

### バックエンドの停止

ターミナル2（バックエンド）で: **Ctrl + C**

### PostgreSQLの停止

```bash
cd /Users/yuki-mac/claude-code/code-review-demo
docker compose down
```

---

## データベース接続情報

参考（アプリケーションで既に設定済み）：

| パラメータ | 値 |
|-----------|-------|
| ホスト    | localhost |
| ポート    | 5432 |
| データベース | codereviewer_db |
| ユーザー  | codereviewer |
| パスワード | localpassword |

---

## 次のステップ

すべてのサーバーが起動していることを確認したら：

1. Phase 2の実装に進む（データベースモデル、マイグレーション）
2. 認証機能の実装（NextAuth.js + JWT）
3. UIコンポーネントの構築（Material-UI）
4. Monaco Editorの統合（コード入力用）
5. コードレビュー機能の実装

---

## 現在のバックグラウンドプロセス

以下のプロセスが現在バックグラウンドで実行中です：

- **バックエンド（FastAPI）**: Shell ID `ee8d76`
- **フロントエンド（Next.js）**: Shell ID `42c3b5`

これらのバックグラウンドプロセスを停止するには：

```bash
# バックエンドの停止
# ターミナル2でCtrl+Cを押す

# フロントエンドの停止
# ターミナル3でCtrl+Cを押す

# またはkillコマンドを使用
kill -9 <PID>
```

---

## Phase 1完了ステータス

✅ **Phase 1.1**: 開発環境セットアップ
✅ **Phase 1.2**: フロントエンド（Next.js）初期化
✅ **Phase 1.3**: バックエンド（FastAPI）初期化
✅ **Phase 1.4**: Docker Compose PostgreSQLセットアップ
✅ **Phase 1.5**: Biome/Ruffフォーマッター設定
✅ **Phase 1.6**: ローカルサーバー起動確認

**Phase 1のすべてのタスクが正常に完了しました！**

**Phase 2: データベース実装**に進む準備が整いました。
