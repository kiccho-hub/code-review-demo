"""
FastAPI application entry point for Code Review Demo.
"""

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded

from app.api.v1 import api_router
from app.core.config import settings
from app.core.exception_handlers import rate_limit_handler
from app.core.rate_limiter import limiter

# ロギング設定（開発環境用）
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)

app = FastAPI(
    title="Code Review Demo API",
    description="AIコードレビューアプリケーション - Backend API",
    version="0.1.0",
    redirect_slashes=False,  # 307リダイレクトを無効化
)

# CORS設定（環境変数から読み込み、カンマ区切りで複数指定可能）
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins_list(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# レート制限設定
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_handler)

# API v1 ルーター登録
app.include_router(api_router, prefix="/api")


@app.get("/")
async def root():
    """Root endpoint - Health check."""
    return {
        "message": "Code Review Demo API",
        "status": "ok",
        "version": "0.1.0",
    }


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy"}
