# ===========================
# Dockerfile for FastAPI Application
# Optimized for production with PostgreSQL and Alembic
# ===========================

# Python 3.11 slim版をベースイメージとして使用（軽量化）
FROM python:3.11-slim

# 作業ディレクトリを設定
WORKDIR /app

# システムパッケージの更新と必要なツールのインストール
# gcc: Python C拡張のコンパイルに必要
# postgresql-client: データベース接続確認用
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Pythonパッケージの依存関係ファイルをコピー
COPY requirements.txt .

# 依存関係のインストール
# --no-cache-dir: キャッシュを使用しない（イメージサイズ削減）
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# アプリケーションコードをコピー
COPY . .

# セキュリティのため非rootユーザーを作成
RUN useradd -m -u 1001 appuser && \
    chown -R appuser:appuser /app

# 非rootユーザーに切り替え
USER appuser

# アプリケーションポート（Cloud Runデフォルト）
EXPOSE 8080

# 環境変数の設定（デフォルト値）
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV PORT=8080

# アプリケーション起動（uvicornを直接実行）
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]