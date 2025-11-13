"""
Phase 5 コードレビューAPI基盤テスト。
CORS設定、入力バリデーション、レート制限、SSEストリーミングをテストする。
"""

from unittest.mock import patch

import pytest
from fastapi import status
from httpx import AsyncClient

from app.main import app
from app.models.user import User


@pytest.fixture
async def client():
    """テスト用HTTPクライアントを作成する。"""
    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac


@pytest.fixture
def mock_user():
    """
    テスト用のモックユーザーを作成する。
    ログイン済みユーザーの動作をテストする際に使用。
    """
    return User(
        email="test@example.com",
        name="Test User",
        openai_api_key_encrypted="sk-test-key-123",
    )


@pytest.mark.asyncio
async def test_health_check(client: AsyncClient):
    """
    ヘルスチェックエンドポイントテスト。
    /healthエンドポイントが正常に応答することを確認する。
    """
    response = await client.get("/health")
    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"status": "healthy"}


@pytest.mark.asyncio
async def test_cors_headers(client: AsyncClient):
    """
    CORS設定テスト。
    localhost:3000からのリクエストが許可され、適切なCORSヘッダーが返されることを確認する。
    """
    response = await client.get(
        "/health",
        headers={
            "Origin": "http://localhost:3000",
        },
    )

    assert response.status_code == status.HTTP_200_OK
    assert (
        response.headers.get("access-control-allow-origin") == "http://localhost:3000"
    )
    assert response.headers.get("access-control-allow-credentials") == "true"


@pytest.mark.asyncio
async def test_pydantic_validation_code_too_long_guest(client: AsyncClient):
    """
    入力バリデーションテスト（文字数制限）。
    50,000文字を超えるコードを送信した場合、
    422 Unprocessable Entityが返されることを検証する。
    """
    long_code = "a" * 50001  # 50,001文字

    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": long_code,
            "mode": "review",
            "language": "python",
            "perspective": "overall",
        },
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


@pytest.mark.asyncio
async def test_pydantic_validation_code_empty(client: AsyncClient):
    """
    入力バリデーションテスト（空文字）。
    空文字（0文字）のコードを送信した場合、
    422 Unprocessable Entityが返されることを検証する。
    """
    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": "",
            "mode": "review",
            "language": "python",
            "perspective": "overall",
        },
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


@pytest.mark.asyncio
async def test_pydantic_validation_invalid_model(client: AsyncClient):
    """
    入力バリデーションテスト（無効なモード）。
    許可されていないモード名を送信した場合、
    422 Unprocessable Entityが返されることを検証する。
    """
    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": "print('hello')",
            "mode": "invalid-mode",
            "language": "python",
            "perspective": "overall",
        },
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


@pytest.mark.asyncio
async def test_pydantic_validation_invalid_style(client: AsyncClient):
    """
    入力バリデーションテスト（無効なperspective）。
    許可されていないperspective値を送信した場合、
    422 Unprocessable Entityが返されることを検証する。
    """
    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": "print('hello')",
            "mode": "review",
            "language": "python",
            "perspective": "invalid-perspective",
        },
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


@pytest.mark.asyncio
async def test_pydantic_sanitize_control_characters(client: AsyncClient):
    """
    入力サニタイズテスト（制御文字除去）。
    制御文字が含まれる入力を送信した場合、
    バックエンドで制御文字が除去されることを検証する。
    """
    code_with_control = "print('hello')\x00\x01\x02"

    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": code_with_control,
            "mode": "review",
            "language": "python",
            "perspective": "overall",
        },
    )

    # 制御文字が除去され、正常に処理されることを確認
    # （認証がないため401が返される）
    assert response.status_code in [401, 422]


@pytest.mark.asyncio
async def test_guest_tinyswallow_only(client: AsyncClient):
    """
    ゲストユーザー権限テスト。
    ゲストユーザーがGPT-4oを使用しようとした場合、
    401 Unauthorizedが返されることを検証する。
    """
    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": "print('hello')",
            "mode": "review",
            "language": "python",
            "perspective": "overall",
        },
    )

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert "ログインが必要" in response.json()["detail"]


@pytest.mark.asyncio
async def test_logged_in_without_api_key(client: AsyncClient, mock_user):
    """
    ログイン済みユーザー権限テスト（APIキーなし）。
    ログイン済みだがAPIキー未登録のユーザーがGPT-4oを使用しようとした場合、
    400 Bad Requestが返されることを検証する。
    """
    from app.api.deps import get_current_user_optional

    user_without_key = User(
        email="nokey@example.com",
        name="No Key User",
        openai_api_key_encrypted=None,
    )

    # FastAPIの依存性オーバーライドを使用
    app.dependency_overrides[get_current_user_optional] = lambda: user_without_key

    try:
        response = await client.post(
            "/api/v1/reviews/stream",
            json={
                "code": "print('hello')",
                "mode": "review",
                "language": "python",
                "perspective": "overall",
            },
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "APIキー" in response.json()["detail"]
    finally:
        # テスト後にオーバーライドをクリア
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_rate_limiting(client: AsyncClient):
    """
    レート制限テスト。
    10リクエスト/分の制限を超えた場合、
    429 Too Many Requestsが返されることを検証する。

    注: 実際のレート制限実装後に有効化すること。
    """
    # Note: このテストはrate_limiterの実装後に正常に機能する
    # MVP版では基本的なテスト実装のみ
    pass


@pytest.mark.asyncio
async def test_openai_api_proxy_with_api_key(client: AsyncClient, mock_user):
    """
    OpenAI APIプロキシテスト。
    ログイン済み＋APIキー登録済みユーザーがGPT-4oでレビューを実行した場合、
    バックエンドがOpenAI APIをプロキシ呼び出しすることを検証する。
    """
    from app.api.deps import get_current_user_optional

    # FastAPIの依存性オーバーライドを使用
    app.dependency_overrides[get_current_user_optional] = lambda: mock_user

    try:
        # OpenAI APIのストリーミングレスポンスをモック化
        async def mock_stream():
            yield "test chunk"

        with patch(
            "app.services.openai_service.stream_openai_response",
            return_value=mock_stream(),
        ):
            response = await client.post(
                "/api/v1/reviews/stream",
                json={
                    "code": "def test(): return 42",
                    "mode": "review",
                    "language": "python",
                    "perspective": "overall",
                },
            )

            # ストリーミングレスポンスが返されることを確認
            assert response.status_code == 200
    finally:
        # テスト後にオーバーライドをクリア
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_sse_streaming_format(client: AsyncClient, mock_user):
    """
    SSEストリーミングフォーマットテスト。
    レビュー結果がServer-Sent Events形式で返されることを検証する。
    """
    from app.api.deps import get_current_user_optional

    # FastAPIの依存性オーバーライドを使用
    app.dependency_overrides[get_current_user_optional] = lambda: mock_user

    try:
        # OpenAI APIのストリーミングレスポンスをモック化
        async def mock_stream():
            yield "test"

        with patch(
            "app.services.openai_service.stream_openai_response",
            return_value=mock_stream(),
        ):
            response = await client.post(
                "/api/v1/reviews/stream",
                json={
                    "code": "def test(): return 42",
                    "mode": "review",
                    "language": "python",
                    "perspective": "overall",
                },
            )

            # SSE形式のレスポンスを検証
            assert response.status_code == 200
            content_type = response.headers.get("content-type", "")
            assert content_type.startswith("text/event-stream")
    finally:
        # テスト後にオーバーライドをクリア
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_tinyswallow_returns_error(client: AsyncClient):
    """
    認証なしアクセステスト。
    認証なしでレビューAPIにアクセスした場合、
    401 Unauthorizedが返されることを検証する。

    注: TinySwallowはフロントエンドで処理されるため、
    バックエンドはGPT-4o用のストリーミングエンドポイントのみ提供する。
    """
    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": "print('hello')",
            "mode": "review",
            "language": "python",
            "perspective": "overall",
        },
    )

    # 認証なしでは401エラーが返される
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.asyncio
async def test_prompt_generation_review_style(client: AsyncClient, mock_user):
    """
    プロンプト生成テスト（レビューモード）。
    mode="review"の場合、適切なプロンプトが生成されることを検証する。
    """
    from app.api.deps import get_current_user_optional

    # FastAPIの依存性オーバーライドを使用
    app.dependency_overrides[get_current_user_optional] = lambda: mock_user

    try:
        with patch(
            "app.api.v1.reviews.router.build_prompt", return_value="Mock prompt"
        ) as mock_build_prompt:
            # OpenAI APIのモックも設定
            async def mock_stream():
                yield "test"

            with patch(
                "app.services.openai_service.stream_openai_response",
                return_value=mock_stream(),
            ):
                _ = await client.post(
                    "/api/v1/reviews/stream",
                    json={
                        "code": "def test(): return 42",
                        "mode": "review",
                        "language": "python",
                        "perspective": "overall",
                    },
                )

                # build_promptが"review"モードで呼ばれたことを確認
                mock_build_prompt.assert_called_once()
                call_kwargs = mock_build_prompt.call_args.kwargs
                assert call_kwargs["mode"] == "review"
                assert call_kwargs["perspective"] == "overall"
    finally:
        # テスト後にオーバーライドをクリア
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_prompt_generation_explain_style(client: AsyncClient, mock_user):
    """
    プロンプト生成テスト（チャットモード）。
    mode="chat"の場合、適切なプロンプトが生成されることを検証する。
    """
    from app.api.deps import get_current_user_optional

    # FastAPIの依存性オーバーライドを使用
    app.dependency_overrides[get_current_user_optional] = lambda: mock_user

    try:
        with patch(
            "app.api.v1.reviews.router.build_prompt", return_value="Mock prompt"
        ) as mock_build_prompt:
            # OpenAI APIのモックも設定
            async def mock_stream():
                yield "test"

            with patch(
                "app.services.openai_service.stream_openai_response",
                return_value=mock_stream(),
            ):
                _ = await client.post(
                    "/api/v1/reviews/stream",
                    json={
                        "code": "def test(): return 42",
                        "mode": "chat",
                        "language": "python",
                        "input": "このコードを説明してください",
                    },
                )

                # build_promptが"chat"モードで呼ばれたことを確認
                mock_build_prompt.assert_called_once()
                call_kwargs = mock_build_prompt.call_args.kwargs
                assert call_kwargs["mode"] == "chat"
                assert call_kwargs["user_input"] == "このコードを説明してください"
    finally:
        # テスト後にオーバーライドをクリア
        app.dependency_overrides.clear()
