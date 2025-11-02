"""
共通テストフィクスチャとヘルパー関数

このモジュールは、全てのテストで共有されるフィクスチャとヘルパー関数を提供します。
pytest は自動的にこのファイルを読み込み、定義されたフィクスチャを全テストで利用可能にします。
"""

from collections.abc import AsyncGenerator

import pytest
from httpx import ASGITransport, AsyncClient
from jose import jwt
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings
from app.core.database import get_db
from app.main import app
from app.models.base import Base
from app.models.user import User


@pytest.fixture
async def engine():
    """
    テスト用の非同期エンジンを作成する。
    各テスト実行前にテーブルを作成し、実行後に削除する。
    """
    engine = create_async_engine(settings.DATABASE_URL, echo=True)

    # テーブルを作成
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    yield engine

    # テーブルを削除
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

    await engine.dispose()


@pytest.fixture
async def db_session(engine) -> AsyncGenerator[AsyncSession, None]:
    """
    テスト用の非同期セッションを作成する。
    各テストで独立したトランザクションを使用する。
    """
    AsyncSessionLocal = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with AsyncSessionLocal() as session:
        yield session


@pytest.fixture
async def client(engine, db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    """
    テスト用のHTTPクライアントを作成する。
    FastAPIアプリケーションに対してHTTPリクエストを送信できる。
    依存性注入をオーバーライドして、テスト用のDBセッションを使用する。
    """

    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app),  # type: ignore
        base_url="http://test",
        follow_redirects=True,
    ) as client:
        yield client

    # クリーンアップ
    app.dependency_overrides.clear()


@pytest.fixture
async def test_user(db_session: AsyncSession) -> User:
    """
    テスト用のユーザーを作成する。
    認証が必要なエンドポイントのテストで使用する。
    """
    user = User(
        email="testuser@example.com",
        name="Test User",
        image="https://example.com/test-user.png",
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


def create_jwt_token(email: str, user_id: str) -> str:
    """
    テスト用のJWTトークンを生成する。

    deps.py の get_current_user_from_cookie() および get_current_user() の実装に合わせて、
    "userId" フィールドを含むペイロードを生成します。

    Args:
        email: ユーザーのメールアドレス
        user_id: ユーザーID（UUID文字列）

    Returns:
        JWT トークン文字列
    """
    payload = {
        "email": email,
        "userId": user_id,  # deps.py の実装に合わせて "userId" を使用
        "sub": user_id,  # JWT標準フィールドとしても含める
        "iat": 1234567890,
        "exp": 9999999999,  # 遠い未来の日時（テスト用）
    }
    return jwt.encode(payload, settings.NEXTAUTH_SECRET, algorithm="HS256")


@pytest.fixture
def auth_headers(test_user: User) -> dict:
    """
    認証ヘッダーを生成する（Cookie認証）。

    Returns:
        Cookieヘッダーを含む辞書
    """
    token = create_jwt_token(test_user.email, str(test_user.id))
    return {"Cookie": f"next-auth.session-token={token}"}


@pytest.fixture
def auth_bearer_headers(test_user: User) -> dict:
    """
    認証ヘッダーを生成する（Bearer Token認証）。

    Returns:
        Authorizationヘッダーを含む辞書
    """
    token = create_jwt_token(test_user.email, str(test_user.id))
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(autouse=True)
async def reset_rate_limiter():
    """
    各テスト後にレート制限をリセットする。

    slowapiのインメモリストレージをクリアし、
    テスト間でレート制限状態が干渉しないようにする。
    """
    yield
    # テスト実行後にレート制限をリセット
    from app.core.rate_limiter import limiter

    # limiterのストレージをリセット
    if hasattr(limiter, "reset"):
        limiter.reset()  # type: ignore
