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

---

## ステップ1: PostgreSQL（Docker Compose）

### PostgreSQLコンテナの起動

```bash
cd /Users/yuki-mac/claude-code/code-review-demo
docker compose up -d
```

### データベース接続テスト

```bash
# PostgreSQLバージョンの確認
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "SELECT version();"

# テーブル一覧の確認
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "\dt"
```

---

## ステップ2: データベースのセットアップ

### マイグレーションの実行

データベーススキーマを作成するため、Alembicマイグレーションを実行します：

```bash
cd /Users/yuki-mac/claude-code/code-review-demo/backend

# 仮想環境の有効化
source venv/bin/activate

# マイグレーションの実行
alembic upgrade head
```

### マイグレーションステータスの確認

```bash
# 現在のマイグレーションバージョンを確認
alembic current

# マイグレーション履歴を確認
alembic history
```

### テーブル作成の確認

マイグレーション実行後、テーブルが正しく作成されたか確認：

```bash
docker exec codereviewer_db psql -U codereviewer -d codereviewer_db -c "\dt"
```

### データベース確認コマンド

データベースの状態を詳細に確認するための便利なコマンド集：

```bash
# PostgreSQLに対話的に接続
docker exec -it codereviewer_db psql -U codereviewer -d codereviewer_db

# テーブル一覧の表示
\dt

# usersテーブルの構造確認（カラム名、型、制約）
\d users

# chat_sessionsテーブルの構造確認
\d chat_sessions

# messagesテーブルの構造確認
\d messages

# ユーザー一覧（見やすい形式）
SELECT id, email, name, created_at FROM users ORDER BY created_at DESC;

# レコード件数の確認
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM chat_sessions;
SELECT COUNT(*) FROM messages;

# 拡張表示モード（長いデータを見やすく縦並び表示）
\x
SELECT * FROM users LIMIT 1;

# 通常表示モードに戻す
\x

# psqlを終了
\q
```

**トラブルシューティング**:

1. **「SELECT * FROM users;」でカラムが見えない場合**:
   - レコードが0件の可能性 → `SELECT COUNT(*) FROM users;` で確認
   - 拡張表示モードを試す → `\x` でトグル
   - 特定カラムのみ表示 → `SELECT id, email, name FROM users;`

2. **テーブルが存在しない場合**:
   - `\dt` でテーブル一覧を確認
   - マイグレーションが未実行の可能性 → `alembic upgrade head` を実行

---

## ステップ3: バックエンド（FastAPI）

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

### バックエンドの動作確認

新しいターミナルを開いて実行：

```bash
# ルートエンドポイントのテスト
curl http://localhost:8000/

# ヘルスチェックエンドポイントのテスト
curl http://localhost:8000/health
```

またはブラウザでアクセス：
- http://localhost:8000/ - ルートエンドポイント
- http://localhost:8000/docs - インタラクティブAPIドキュメント（Swagger UI）
- http://localhost:8000/redoc - 代替APIドキュメント（ReDoc）

---

## ステップ4: フロントエンド（Next.js）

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

ブラウザで **http://localhost:3000** にアクセスして動作を確認してください。
