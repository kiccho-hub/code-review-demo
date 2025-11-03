# ローカルサーバー起動ガイド

## 🚀 クイックスタート（既にセットアップ済みの場合）

**すでに初回セットアップが完了している場合**は、以下の3ステップで起動できます：

### ステップ1: PostgreSQL起動

```bash
cd /path/to/code-review-demo
docker compose up -d
```

### ステップ2: バックエンド起動

**ターミナル1：**

```bash
cd /path/to/code-review-demo/backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### ステップ3: フロントエンド起動

**ターミナル2：**

```bash
cd /path/to/code-review-demo/frontend
npm run dev
```

**✅ 完了！** ブラウザで **http://localhost:3000** にアクセスしてください。

---

## 📦 初回セットアップ（Gitクローン直後）

Gitからクローンしたばかりの場合は、以下の手順で環境をセットアップしてください。

### 前提条件の確認

以下がインストールされていることを確認してください：

- **Docker Desktop**（起動している状態）
- **Node.js 18+**
- **Python 3.11+**

```bash
# バージョン確認
docker --version
node -v
python3 --version
```

---

### 1. リポジトリのクローン

```bash
git clone https://github.com/kiccho-hub/code-review-demo.git
cd code-review-demo
```

---

### 2. バックエンドのセットアップ

#### 2-1. Python仮想環境の作成

```bash
cd backend

# 仮想環境の作成
python3 -m venv venv

# 仮想環境の有効化
source venv/bin/activate

# 依存関係のインストール
pip install --upgrade pip
pip install -r requirements.txt
```

#### 2-2. 環境変数の設定

`.env.example`をコピーして`.env`ファイルを作成：

```bash
cp .env.example .env
```

必要に応じて`.env`ファイルを編集してください。

---

### 3. フロントエンドのセットアップ

```bash
cd ../frontend

# 依存関係のインストール
npm install
```

#### 環境変数の設定

`.env.local.example`をコピーして`.env.local`ファイルを作成：

```bash
cp .env.local.example .env.local
```

必要に応じて`.env.local`ファイルを編集してください。

---

### 4. データベースのセットアップ

#### 4-1. PostgreSQLコンテナの起動

```bash
cd ..  # プロジェクトルートに戻る
docker compose up -d
```

#### 4-2. データベース接続の確認

```bash
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "SELECT version();"
```

#### 4-3. マイグレーションの実行

```bash
cd backend
source venv/bin/activate
alembic upgrade head
```

#### 4-4. テーブル作成の確認

```bash
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "\dt"
```

以下のテーブルが表示されればOK：
- `users`
- `chat_sessions`
- `messages`
- `alembic_version`

---

### 5. サーバーの起動

#### 5-1. バックエンドサーバー起動

**ターミナル1：**

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**動作確認**:
- http://localhost:8000/ - ルートエンドポイント
- http://localhost:8000/docs - API ドキュメント（Swagger UI）

#### 5-2. フロントエンドサーバー起動

**ターミナル2：**

```bash
cd frontend
npm run dev
```

**✅ 完了！** ブラウザで **http://localhost:3000** にアクセスしてください。

---

## 📊 データベース操作リファレンス

### マイグレーション管理

```bash
cd backend
source venv/bin/activate

# 現在のマイグレーションバージョンを確認
alembic current

# マイグレーション履歴を確認
alembic history

# 最新バージョンにアップグレード
alembic upgrade head

# 1つ前にロールバック
alembic downgrade -1

# 新規マイグレーション作成
alembic revision --autogenerate -m "説明"
```

### PostgreSQL操作

#### 対話的にPostgreSQLに接続

```bash
docker exec -it codereviewer_db psql -U codereviewer -d codereviewer_db
```

#### よく使うSQL操作

```sql
-- テーブル一覧の表示
\dt

-- テーブル構造の確認
\d users
\d chat_sessions
\d messages

-- ユーザー一覧
SELECT id, email, name, created_at FROM users ORDER BY created_at DESC;

-- レコード件数の確認
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM chat_sessions;
SELECT COUNT(*) FROM messages;

-- 拡張表示モード（長いデータを縦並び表示）
\x
SELECT * FROM users LIMIT 1;

-- 通常表示モードに戻す
\x

-- psqlを終了
\q
```

#### Docker経由のクイックコマンド

```bash
# テーブル一覧の表示
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "\dt"

# ユーザー一覧の表示
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "SELECT * FROM users;"

# レコード件数の確認
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "SELECT COUNT(*) FROM users;"
```

---

## 🔧 トラブルシューティング

### PostgreSQL関連

#### ポート競合エラー（5432ポートが使用中）

```bash
# ポート使用状況の確認
lsof -i :5432

# プロセスの終了（必要な場合）
kill -9 <PID>
```

#### テーブルが存在しない

```bash
# テーブル一覧の確認
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "\dt"

# マイグレーションの実行
cd backend
source venv/bin/activate
alembic upgrade head
```

#### データベースのリセット

```bash
# コンテナの停止と削除
docker compose down -v

# コンテナの再起動
docker compose up -d

# マイグレーションの再実行
cd backend
source venv/bin/activate
alembic upgrade head
```

---

### バックエンド関連

#### ポート競合エラー（8000ポートが使用中）

```bash
# ポート使用状況の確認
lsof -i :8000

# プロセスの終了
kill -9 <PID>
```

#### 依存関係のエラー

```bash
cd backend
source venv/bin/activate

# 依存関係の再インストール
pip install --upgrade pip
pip install -r requirements.txt
```

#### Alembicエラー

```bash
# マイグレーションステータスの確認
alembic current

# マイグレーション履歴の確認
alembic history

# 強制的に最新バージョンにアップグレード
alembic upgrade head
```

---

### フロントエンド関連

#### ポート競合エラー（3000ポートが使用中）

```bash
# ポート使用状況の確認
lsof -i :3000

# プロセスの終了
kill -9 <PID>
```

#### 依存関係のエラー

```bash
cd frontend

# node_modulesの削除
rm -rf node_modules package-lock.json

# 依存関係の再インストール
npm install
```

#### ビルドエラー

```bash
cd frontend

# Next.jsのキャッシュをクリア
rm -rf .next

# 再ビルド
npm run dev
```

---

## 🐛 デバッグ方法

### バックエンドのログ確認

```bash
# FastAPIサーバーのログ
# ターミナル1で実行中のバックエンドサーバーのログを確認
```

### フロントエンドのログ確認

```bash
# Next.jsサーバーのログ
# ターミナル2で実行中のフロントエンドサーバーのログを確認
```

### PostgreSQLのログ確認

```bash
# Dockerコンテナのログを確認
docker compose logs -f postgres
```

### APIリクエストのテスト

```bash
# ルートエンドポイントのテスト
curl http://localhost:8000/

# ヘルスチェックエンドポイントのテスト
curl http://localhost:8000/health

# ユーザー作成（例）
curl -X POST http://localhost:8000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "name": "Test User",
    "image": "https://example.com/avatar.png"
  }'
```

---

## 📝 補足情報

### 開発時のワークフロー

1. **コード修正時**: ホットリロードが有効なので、保存するだけで自動的に反映されます
2. **DBスキーマ変更時**: Alembicマイグレーションを作成・実行してください
3. **依存関係追加時**: `requirements.txt`（バックエンド）または`package.json`（フロントエンド）を更新後、再インストールしてください

### 環境変数

- バックエンド: `backend/.env`
- フロントエンド: `frontend/.env.local`

詳細は各ディレクトリの`.env.example`を参照してください。

### ディレクトリ構成

```
code-review-demo/
├── backend/          # FastAPI バックエンド
│   ├── app/          # アプリケーションコード
│   ├── alembic/      # DBマイグレーション
│   ├── tests/        # テストコード
│   └── venv/         # Python仮想環境
├── frontend/         # Next.js フロントエンド
│   ├── app/          # App Router
│   ├── components/   # Reactコンポーネント
│   └── lib/          # ユーティリティ
└── docker-compose.yml # PostgreSQL設定
```
