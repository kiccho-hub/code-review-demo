"""
認証・認可用の依存性注入関数

このモジュールは、FastAPIエンドポイントで使用する認証関連の依存性を提供します。
"""

from typing import Optional

import fastapi
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.models.user import User

# 再エクスポート: get_dbをこのモジュールから利用可能にする
__all__ = [
    "get_db",
    "get_current_user",
    "get_current_user_optional",
    "get_current_user_from_cookie",
]

security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    JWTトークンを検証し、現在のユーザーを取得（認証必須）

    Args:
        credentials: Bearer Token
        db: データベースセッション

    Returns:
        User: ログインユーザー

    Raises:
        HTTPException: トークン検証失敗時（401 Unauthorized）
    """
    try:
        token = credentials.credentials

        # JWT検証
        payload = jwt.decode(token, settings.NEXTAUTH_SECRET, algorithms=["HS256"])

        email: Optional[str] = payload.get("email")
        if email is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )

        # ユーザー取得
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
            )

        return user

    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        )


async def get_current_user_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(
        HTTPBearer(auto_error=False)
    ),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """
    ゲストアクセス対応版：トークンがない場合はNoneを返す

    Args:
        credentials: Bearer Token（オプション）
        db: データベースセッション

    Returns:
        Optional[User]: ログインユーザー（ゲストの場合はNone）

    Raises:
        HTTPException: トークンが提供されているが検証失敗時（401 Unauthorized）
    """
    if credentials is None:
        return None

    return await get_current_user(credentials, db)


async def get_current_user_from_cookie(
    request: "fastapi.Request",
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Cookieから認証情報を取得し、現在のユーザーを返す（Cookie認証）

    開発環境と本番環境の両方に対応したCookie取得ロジック:
    - 開発環境（HTTP）: next-auth.session-token
    - 本番環境（HTTPS）: __Secure-next-auth.session-token

    Args:
        request: FastAPIリクエストオブジェクト
        db: データベースセッション

    Returns:
        User: ログインユーザー

    Raises:
        HTTPException: Cookie未提供、またはトークン検証失敗時（401 Unauthorized）
    """
    import logging

    logger = logging.getLogger(__name__)

    # Cookie取得（開発/本番両対応）
    session_token = (
        request.cookies.get("next-auth.session-token")
        or request.cookies.get("__Secure-next-auth.session-token")
    )

    # デバッグログ: Cookieの存在確認
    logger.info(f"[AUTH DEBUG] Available cookies: {list(request.cookies.keys())}")
    logger.info(f"[AUTH DEBUG] Session token found: {bool(session_token)}")

    if not session_token:
        logger.warning("[AUTH DEBUG] No session token found in cookies")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    try:
        # JWT検証
        logger.info(f"[AUTH DEBUG] Decoding JWT with secret: {settings.NEXTAUTH_SECRET[:10]}...")
        payload = jwt.decode(
            session_token, settings.NEXTAUTH_SECRET, algorithms=["HS256"]
        )

        email: Optional[str] = payload.get("email")
        logger.info(f"[AUTH DEBUG] Decoded email: {email}")

        if email is None:
            logger.warning("[AUTH DEBUG] Email not found in JWT payload")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )

        # ユーザー取得
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        if user is None:
            logger.warning(f"[AUTH DEBUG] User not found for email: {email}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
            )

        logger.info(f"[AUTH DEBUG] User authenticated successfully: {user.id}")
        return user

    except JWTError as e:
        logger.error(f"[AUTH DEBUG] JWT validation failed: {type(e).__name__} - {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        )
