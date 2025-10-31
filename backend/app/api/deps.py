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

    フロントエンドプロキシから送信されたJWTトークン（Authorizationヘッダー）を検証します。
    - フロントエンド: JWEトークン（Cookie）→ JWTに変換 → Authorizationヘッダーで送信
    - バックエンド: Authorizationヘッダーから取得 → JWT検証 → ユーザー取得

    Args:
        credentials: Bearer Token（Authorizationヘッダー経由）
        db: データベースセッション

    Returns:
        User: ログインユーザー

    Raises:
        HTTPException: トークン検証失敗時（401 Unauthorized）
    """
    import logging

    logger = logging.getLogger(__name__)

    try:
        token = credentials.credentials
        logger.info(
            f"[AUTH DEBUG] Validating JWT from Authorization header: {token[:20]}..."
        )

        # JWT検証
        payload = jwt.decode(token, settings.NEXTAUTH_SECRET, algorithms=["HS256"])
        logger.info(f"[AUTH DEBUG] JWT payload decoded: {payload}")

        user_id: Optional[str] = payload.get("userId")
        if user_id is None:
            logger.warning("[AUTH DEBUG] userId not found in JWT payload")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )

        # ユーザー取得（idで検索 - 主キー検索で高速＆不変）
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if user is None:
            logger.warning(f"[AUTH DEBUG] User not found for userId: {user_id}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
            )

        logger.info(f"[AUTH DEBUG] User authenticated successfully: {user.id}")
        return user

    except JWTError as e:
        logger.error(
            f"[AUTH DEBUG] JWT validation failed: {type(e).__name__} - {str(e)}"
        )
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
    import base64
    import json
    import logging

    logger = logging.getLogger(__name__)

    # Cookie取得（開発/本番両対応）
    session_token = request.cookies.get(
        "next-auth.session-token"
    ) or request.cookies.get("__Secure-next-auth.session-token")

    # デバッグログ: Cookieの存在確認
    logger.info(f"[AUTH DEBUG] Available cookies: {list(request.cookies.keys())}")
    logger.info(f"[AUTH DEBUG] Session token found: {bool(session_token)}")

    if not session_token:
        logger.warning("[AUTH DEBUG] No session token found in cookies")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # JWE（暗号化トークン）とJWT（署名のみ）を判定
    if session_token and session_token.startswith("eyJ"):
        try:
            # トークンヘッダーをデコードして形式を確認
            header_part = session_token.split(".")[0]
            # Base64デコード時にパディングを追加
            padding = "=" * (4 - len(header_part) % 4)
            header = json.loads(
                base64.urlsafe_b64decode(header_part + padding).decode()
            )
            logger.info(f"[AUTH DEBUG] Token header: {header}")

            # JWE形式の場合（enc フィールドが存在）
            if "enc" in header:
                logger.error(
                    "[AUTH ERROR] JWE token detected, but backend expects JWT. "
                    "Please configure NextAuth.js to use JWT encoding instead of JWE."
                )
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="JWE tokens are not supported. Please reconfigure authentication.",
                )
        except (IndexError, json.JSONDecodeError, UnicodeDecodeError):
            # ヘッダーのデコードに失敗した場合はJWT検証に進む
            logger.warning(
                "[AUTH DEBUG] Failed to decode token header, proceeding with JWT validation"
            )

    try:
        # JWT検証
        logger.info(
            f"[AUTH DEBUG] Decoding JWT with secret: {settings.NEXTAUTH_SECRET[:10]}..."
        )
        payload = jwt.decode(
            session_token, settings.NEXTAUTH_SECRET, algorithms=["HS256"]
        )

        user_id: Optional[str] = payload.get("userId")
        logger.info(f"[AUTH DEBUG] Decoded userId: {user_id}")

        if user_id is None:
            logger.warning("[AUTH DEBUG] userId not found in JWT payload")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )

        # ユーザー取得（idで検索 - 主キー検索で高速＆不変）
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if user is None:
            logger.warning(f"[AUTH DEBUG] User not found for userId: {user_id}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
            )

        logger.info(f"[AUTH DEBUG] User authenticated successfully: {user.id}")
        return user

    except JWTError as e:
        logger.error(
            f"[AUTH DEBUG] JWT validation failed: {type(e).__name__} - {str(e)}"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        )
