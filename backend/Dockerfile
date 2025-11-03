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

# アプリケーションポート
EXPOSE 8000

# ヘルスチェック設定（Cloud Runが定期的にチェック）
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8000/health')" || exit 1

# 環境変数の設定（デフォルト値）
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# 起動スクリプトを作成
RUN echo '#!/bin/sh\n\
echo "Starting application..."\n\
echo "Running database migrations..."\n\
alembic upgrade head\n\
echo "Migrations completed."\n\
echo "Starting FastAPI server..."\n\
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1\n\
' > /app/start.sh && chmod +x /app/start.sh

# アプリケーション起動
CMD ["/app/start.sh"]