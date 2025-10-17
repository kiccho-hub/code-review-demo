"""API v1ルーター"""

from fastapi import APIRouter

from app.api.v1.api_keys import router as api_keys_router
from app.api.v1.users import router as users_router

api_router = APIRouter(prefix="/v1")

# ルーター登録
api_router.include_router(users_router)
api_router.include_router(api_keys_router)

__all__ = ["api_router"]
