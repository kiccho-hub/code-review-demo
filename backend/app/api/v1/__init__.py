"""API v1ルーター"""

from fastapi import APIRouter

from app.api.v1.api_keys import router as api_keys_router
from app.api.v1.reviews.router import router as reviews_router
from app.api.v1.sessions import router as sessions_router
from app.api.v1.users import router as users_router

api_router = APIRouter(prefix="/v1", redirect_slashes=False)

# ルーター登録
api_router.include_router(users_router)
api_router.include_router(api_keys_router)
api_router.include_router(reviews_router, prefix="/reviews", tags=["reviews"])
api_router.include_router(sessions_router)

__all__ = ["api_router"]
