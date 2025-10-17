"""
カスタム例外ハンドラー。
統一されたエラーレスポンス形式を提供します。
"""

from fastapi import Request
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded


async def rate_limit_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    """
    レート制限超過時のカスタムハンドラー。

    統一されたエラーレスポンス形式でレート制限エラーを返します:
    {
        "error": {
            "type": "RATE_LIMIT_ERROR",
            "message": "ユーザー向けメッセージ",
            "retry_after": 60
        }
    }

    Args:
        request: FastAPIリクエストオブジェクト
        exc: RateLimitExceeded例外

    Returns:
        JSONResponse: 429ステータスコードとエラー詳細
    """
    return JSONResponse(
        status_code=429,
        content={
            "error": {
                "type": "RATE_LIMIT_ERROR",
                "message": "リクエスト制限に達しました。1分後に再度お試しください。",
                "retry_after": exc.retry_after if hasattr(exc, "retry_after") else 60,
            }
        },
    )
