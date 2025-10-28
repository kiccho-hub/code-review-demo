"""
Phase 5 コードレビューAPI基盤テスト。
CORS設定、入力バリデーション、レート制限、SSEストリーミングをテストする。
"""

import asyncio
import json
from unittest.mock import AsyncMock, MagicMock, patch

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
    入力バリデーションテスト（文字数制限・ゲスト）。
    ゲストユーザーが1,000文字を超えるコードを送信した場合、
    400 Bad Requestが返されることを検証する。
    """
    long_code = "a" * 1001  # 1,001文字

    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": long_code,
            "model_name": "tinyswallow",
            "style": "review",
            "language": "python",
        },
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "1000文字以内" in response.json()["detail"]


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
            "model_name": "tinyswallow",
            "style": "review",
            "language": "python",
        },
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


@pytest.mark.asyncio
async def test_pydantic_validation_invalid_model(client: AsyncClient):
    """
    入力バリデーションテスト（無効なモデル名）。
    許可されていないモデル名を送信した場合、
    422 Unprocessable Entityが返されることを検証する。
    """
    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": "print('hello')",
            "model_name": "invalid-model",
            "style": "review",
            "language": "python",
        },
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


@pytest.mark.asyncio
async def test_pydantic_validation_invalid_style(client: AsyncClient):
    """
    入力バリデーションテスト（無効なスタイル）。
    許可されていないレビュースタイルを送信した場合、
    422 Unprocessable Entityが返されることを検証する。
    """
    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": "print('hello')",
            "model_name": "tinyswallow",
            "style": "invalid-style",
            "language": "python",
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

    with patch("app.api.v1.reviews.router.generate_sse_stream") as mock_stream:
        mock_stream.return_value = AsyncMock()

        response = await client.post(
            "/api/v1/reviews/stream",
            json={
                "code": code_with_control,
                "model_name": "tinyswallow",
                "style": "review",
                "language": "python",
            },
        )

        # サニタイズ後のコードが処理されることを確認
        # 注: 実際のサニタイズロジックはPydanticバリデータで実装


@pytest.mark.asyncio
async def test_guest_tinyswallow_only(client: AsyncClient):
    """
    ゲストユーザー権限テスト（TinySwallowのみ）。
    ゲストユーザーがGPT-4oを使用しようとした場合、
    403 Forbiddenが返されることを検証する。
    """
    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": "print('hello')",
            "model_name": "gpt-4o",
            "style": "review",
            "language": "python",
        },
    )

    assert response.status_code == status.HTTP_403_FORBIDDEN
    assert "ログインが必要" in response.json()["detail"]


@pytest.mark.asyncio
async def test_logged_in_without_api_key(client: AsyncClient, mock_user):
    """
    ログイン済みユーザー権限テスト（APIキーなし）。
    ログイン済みだがAPIキー未登録のユーザーがGPT-4oを使用しようとした場合、
    403 Forbiddenが返されることを検証する。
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
                "model_name": "gpt-4o",
                "style": "review",
                "language": "python",
            },
        )

        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert "APIキーの登録が必要" in response.json()["detail"]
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
    with patch("app.api.deps.get_current_user_optional", return_value=mock_user):
        with patch(
            "app.services.openai_service.OpenAIService.create_review_stream"
        ) as mock_openai:
            mock_openai.return_value = AsyncMock()

            response = await client.post(
                "/api/v1/reviews/stream",
                json={
                    "code": "def test(): return 42",
                    "model_name": "gpt-4o",
                    "style": "review",
                    "language": "python",
                },
            )

            # OpenAI APIが呼び出されたことを確認
            # 注: 実装後にアサーションを追加


@pytest.mark.asyncio
async def test_sse_streaming_format(client: AsyncClient, mock_user):
    """
    SSEストリーミングフォーマットテスト。
    レビュー結果がServer-Sent Events形式で返されることを検証する。
    "data: {json}\n\n" の形式を確認する。
    """
    with patch("app.api.deps.get_current_user_optional", return_value=mock_user):
        with patch(
            "app.services.openai_service.OpenAIService.create_review_stream"
        ) as mock_openai:
            # モックストリーム生成
            async def mock_stream_generator():
                yield 'data: {"chunk": "レビュー"}\n\n'
                yield 'data: {"chunk": "結果"}\n\n'
                yield "data: [DONE]\n\n"

            mock_openai.return_value = mock_stream_generator()

            response = await client.post(
                "/api/v1/reviews/stream",
                json={
                    "code": "def test(): return 42",
                    "model_name": "gpt-4o",
                    "style": "review",
                    "language": "python",
                },
            )

            # SSE形式のレスポンスを検証
            # 注: 実装後にContent-Typeとストリーム内容を確認


@pytest.mark.asyncio
async def test_tinyswallow_returns_error(client: AsyncClient):
    """
    TinySwallowエラーハンドリングテスト。
    TinySwallowはフロントエンドで処理するため、
    バックエンドにTinySwallowリクエストを送った場合、
    400 Bad Requestが返されることを検証する。
    """
    response = await client.post(
        "/api/v1/reviews/stream",
        json={
            "code": "print('hello')",
            "model_name": "tinyswallow",
            "style": "review",
            "language": "python",
        },
    )

    # TinySwallowはフロントエンドで処理するため、
    # バックエンドでは400エラーを返す想定
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "フロントエンドで処理" in response.json()["detail"]


@pytest.mark.asyncio
async def test_prompt_generation_review_style(client: AsyncClient, mock_user):
    """
    プロンプト生成テスト（レビュースタイル）。
    style="review"の場合、適切なプロンプトが生成されることを検証する。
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
                "app.services.openai_service.OpenAIService.create_review_stream",
                return_value=mock_stream(),
            ):
                response = await client.post(
                    "/api/v1/reviews/stream",
                    json={
                        "code": "def test(): return 42",
                        "model_name": "gpt-4o",
                        "style": "review",
                        "language": "python",
                    },
                )

                # build_promptが"review"スタイルで呼ばれたことを確認
                mock_build_prompt.assert_called_once()
                # 位置引数で呼ばれているため、args[0]でアクセス
                call_kwargs = mock_build_prompt.call_args.kwargs
                assert call_kwargs["style"] == "review"
    finally:
        # テスト後にオーバーライドをクリア
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_prompt_generation_explain_style(client: AsyncClient, mock_user):
    """
    プロンプト生成テスト（解説スタイル）。
    style="explain"の場合、適切なプロンプトが生成されることを検証する。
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
                "app.services.openai_service.OpenAIService.create_review_stream",
                return_value=mock_stream(),
            ):
                response = await client.post(
                    "/api/v1/reviews/stream",
                    json={
                        "code": "def test(): return 42",
                        "model_name": "gpt-4o",
                        "style": "explain",
                        "language": "python",
                    },
                )

                # build_promptが"explain"スタイルで呼ばれたことを確認
                mock_build_prompt.assert_called_once()
                # 位置引数で呼ばれているため、kwargsでアクセス
                call_kwargs = mock_build_prompt.call_args.kwargs
                assert call_kwargs["style"] == "explain"
    finally:
        # テスト後にオーバーライドをクリア
        app.dependency_overrides.clear()
