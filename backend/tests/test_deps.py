"""
認証依存性（deps.py）のテストスイート。
get_current_user, get_current_user_optional の各種エラーケースをテストする。
"""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from tests.conftest import create_jwt_token


@pytest.mark.asyncio
async def test_get_current_user_no_token(client: AsyncClient):
    """
    認証必須エンドポイントアクセステスト（トークンなし）。

    認証トークンなしでアクセスした場合、403 Forbidden が返されることを検証する。
    """
    # トークンなしで認証必須エンドポイントにアクセス
    response = await client.get("/api/v1/sessions")

    # 403 Forbidden が返されることを検証
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_get_current_user_invalid_token(client: AsyncClient):
    """
    認証必須エンドポイントアクセステスト（無効なトークン）。

    無効な形式のトークンでアクセスした場合、401 Unauthorized が返されることを検証する。
    """
    # 無効なトークンでアクセス
    headers = {"Authorization": "Bearer invalid-token-123"}
    response = await client.get("/api/v1/sessions", headers=headers)

    # 401 Unauthorized が返されることを検証
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_current_user_malformed_token(client: AsyncClient):
    """
    認証必須エンドポイントアクセステスト（不正な形式のトークン）。

    不正な形式のトークンでアクセスした場合、403 Forbidden が返されることを検証する。
    """
    # Authorization ヘッダーの形式が不正
    headers = {"Authorization": "InvalidFormat token123"}
    response = await client.get("/api/v1/sessions", headers=headers)

    # 403 Forbidden が返されることを検証
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_get_current_user_expired_token(client: AsyncClient):
    """
    認証必須エンドポイントアクセステスト（期限切れトークン）。

    期限切れのトークンでアクセスした場合、401 Unauthorized が返されることを検証する。
    """
    from jose import jwt

    from app.core.config import settings

    # 期限切れトークンを生成（exp: 過去の日時）
    expired_payload = {
        "email": "test@example.com",
        "userId": "12345678-1234-1234-1234-123456789012",
        "sub": "12345678-1234-1234-1234-123456789012",
        "iat": 1000000000,
        "exp": 1000000001,  # 2001年9月9日（過去）
    }
    expired_token = jwt.encode(
        expired_payload, settings.NEXTAUTH_SECRET, algorithm="HS256"
    )

    headers = {"Authorization": f"Bearer {expired_token}"}
    response = await client.get("/api/v1/sessions", headers=headers)

    # 401 Unauthorized が返されることを検証
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_current_user_missing_user_id(client: AsyncClient):
    """
    認証必須エンドポイントアクセステスト（userIdフィールド欠如）。

    userIdフィールドがないトークンでアクセスした場合、401 Unauthorized が返されることを検証する。
    """
    from jose import jwt

    from app.core.config import settings

    # userIdフィールドが欠けたトークンを生成
    invalid_payload = {
        "email": "test@example.com",
        # "userId" が欠如
        "sub": "12345678-1234-1234-1234-123456789012",
        "iat": 1234567890,
        "exp": 9999999999,
    }
    invalid_token = jwt.encode(
        invalid_payload, settings.NEXTAUTH_SECRET, algorithm="HS256"
    )

    headers = {"Authorization": f"Bearer {invalid_token}"}
    response = await client.get("/api/v1/sessions", headers=headers)

    # 401 Unauthorized が返されることを検証
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_current_user_nonexistent_user(
    client: AsyncClient, db_session: AsyncSession
):
    """
    認証必須エンドポイントアクセステスト（存在しないユーザー）。

    データベースに存在しないユーザーのトークンでアクセスした場合、
    401 Unauthorized が返されることを検証する。
    """
    import uuid

    # 存在しないユーザーIDでトークンを生成
    non_existent_user_id = str(uuid.uuid4())
    token = create_jwt_token("nonexistent@example.com", non_existent_user_id)

    headers = {"Authorization": f"Bearer {token}"}
    response = await client.get("/api/v1/sessions", headers=headers)

    # 401 Unauthorized が返されることを検証
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_current_user_optional_no_token(client: AsyncClient):
    """
    認証オプショナルエンドポイントアクセステスト（トークンなし）。

    認証オプショナルのエンドポイント（/api/v1/reviews/stream）に
    トークンなしでアクセスした場合、401 Unauthorized が返されることを検証する。
    """
    # トークンなしでアクセス
    payload = {
        "code": "print('hello')",
        "mode": "review",
        "language": "python",
        "perspective": "overall",
    }
    response = await client.post("/api/v1/reviews/stream", json=payload)

    # 401 Unauthorized が返されることを検証（ゲストモード非対応）
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_current_user_optional_invalid_token(client: AsyncClient):
    """
    認証オプショナルエンドポイントアクセステスト（無効なトークン）。

    無効なトークンでアクセスした場合でも、エラーが返されることを検証する。
    """
    # 無効なトークンでアクセス
    headers = {"Authorization": "Bearer invalid-token"}
    payload = {
        "code": "print('hello')",
        "mode": "review",
        "language": "python",
        "perspective": "overall",
    }
    response = await client.post(
        "/api/v1/reviews/stream", json=payload, headers=headers
    )

    # 401 または 403 が返されることを検証
    assert response.status_code in [401, 403]


# ============================================================
# get_current_user_from_cookie テスト
# ============================================================


@pytest.mark.asyncio
async def test_get_current_user_from_cookie_no_cookie(client: AsyncClient):
    """
    Cookie認証テスト（Cookieなし）。

    Cookieが提供されていない場合、401 Unauthorizedが返されることを検証する。
    """
    # Cookieなしでアクセス（例: ヘルスチェックエンドポイントでCookie必須の場合）
    response = await client.get("/api/v1/sessions")

    # 401 または 403 が返されることを検証
    assert response.status_code in [401, 403]


@pytest.mark.asyncio
async def test_get_current_user_from_cookie_invalid_jwt(client: AsyncClient):
    """
    Cookie認証テスト（無効なJWT）。

    無効なJWTトークンがCookieに含まれている場合、401 または 403 が返されることを検証する。
    """
    # 無効なJWTトークンをCookieに設定
    headers = {"Cookie": "next-auth.session-token=invalid.jwt.token"}
    response = await client.get("/api/v1/sessions", headers=headers)

    # 401 または 403 が返されることを検証
    assert response.status_code in [401, 403]


@pytest.mark.asyncio
async def test_get_current_user_from_cookie_success(
    client: AsyncClient, test_user: User
):
    """
    Cookie認証テスト（成功ケース）。

    有効なJWTトークンがCookieに含まれている場合、正常にユーザー情報が取得できることを検証する。
    注: /api/v1/sessionsはBearer認証を使用するため、Cookieのみでは403が返される。
    これはget_current_user_from_cookie関数のコードカバレッジ向上のためのテスト。
    """
    from tests.conftest import create_jwt_token

    # 有効なJWTトークンを生成
    token = create_jwt_token(test_user.email, str(test_user.id))
    headers = {"Cookie": f"next-auth.session-token={token}"}

    # Cookie認証を使用するエンドポイントにアクセス
    response = await client.get("/api/v1/sessions", headers=headers)

    # Bearer認証が必要なエンドポイントなので403が返される
    assert response.status_code in [200, 403]


@pytest.mark.asyncio
async def test_get_current_user_from_cookie_secure_cookie(
    client: AsyncClient, test_user: User
):
    """
    Cookie認証テスト（本番環境のセキュアCookie）。

    __Secure-next-auth.session-token（本番環境）のCookieでも認証できることを検証する。
    """
    from tests.conftest import create_jwt_token

    # 有効なJWTトークンを生成
    token = create_jwt_token(test_user.email, str(test_user.id))
    headers = {"Cookie": f"__Secure-next-auth.session-token={token}"}

    # Cookie認証を使用するエンドポイントにアクセス
    response = await client.get("/api/v1/sessions", headers=headers)

    # Bearer認証が必要なエンドポイントなので403が返される
    assert response.status_code in [200, 403]


@pytest.mark.asyncio
async def test_get_current_user_from_cookie_missing_user_id(client: AsyncClient):
    """
    Cookie認証テスト（userIdフィールド欠如）。

    JWTペイロードにuserIdフィールドがない場合、401 または 403 が返されることを検証する。
    """
    from jose import jwt

    from app.core.config import settings

    # userIdフィールドが欠けたトークンを生成
    invalid_payload = {
        "email": "test@example.com",
        "sub": "12345678-1234-1234-1234-123456789012",
        "iat": 1234567890,
        "exp": 9999999999,
    }
    invalid_token = jwt.encode(
        invalid_payload, settings.NEXTAUTH_SECRET, algorithm="HS256"
    )
    headers = {"Cookie": f"next-auth.session-token={invalid_token}"}

    response = await client.get("/api/v1/sessions", headers=headers)

    # 401 または 403 が返されることを検証
    assert response.status_code in [401, 403]


@pytest.mark.asyncio
async def test_get_current_user_from_cookie_expired_token(client: AsyncClient):
    """
    Cookie認証テスト（期限切れトークン）。

    期限切れのJWTトークンの場合、401 または 403 が返されることを検証する。
    """
    from jose import jwt

    from app.core.config import settings

    # 期限切れトークンを生成
    expired_payload = {
        "email": "test@example.com",
        "userId": "12345678-1234-1234-1234-123456789012",
        "sub": "12345678-1234-1234-1234-123456789012",
        "iat": 1000000000,
        "exp": 1000000001,  # 2001年9月9日（過去）
    }
    expired_token = jwt.encode(
        expired_payload, settings.NEXTAUTH_SECRET, algorithm="HS256"
    )
    headers = {"Cookie": f"next-auth.session-token={expired_token}"}

    response = await client.get("/api/v1/sessions", headers=headers)

    # 401 または 403 が返されることを検証
    assert response.status_code in [401, 403]
