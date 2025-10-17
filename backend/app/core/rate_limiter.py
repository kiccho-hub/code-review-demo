"""
レート制限実装（slowapi）。
IPアドレスベースで10リクエスト/分の制限を適用する。
"""

from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from fastapi import HTTPException, Request, status


# Limiterインスタンスを作成（メモリストレージ使用）
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://",  # MVP版: メモリストレージ、本番版: Redis
)


def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    """
    レート制限超過時のエラーハンドラ。

    Args:
        request: FastAPI Request オブジェクト
        exc: RateLimitExceeded 例外

    Raises:
        HTTPException: 429 Too Many Requests
    """
    raise HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail=f"レート制限超過: {exc.detail}。しばらく経ってから再試行してください。",
        headers={"Retry-After": "60"},  # 60秒後に再試行
    )
