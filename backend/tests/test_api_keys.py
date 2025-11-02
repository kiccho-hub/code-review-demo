"""
APIキー管理エンドポイントのテスト

テスト対象:
- GET /api/v1/api-keys/status - APIキー登録状態の取得
- POST /api/v1/api-keys/register - APIキーの登録
- PUT /api/v1/api-keys/update - APIキーの更新
- DELETE /api/v1/api-keys/delete - APIキーの削除
"""

from unittest.mock import AsyncMock, patch

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


@pytest.mark.asyncio
async def test_get_api_key_status_not_registered(
    client: AsyncClient, test_user: User, auth_bearer_headers: dict
):
    """
    APIキー未登録状態の取得テスト。
    APIキーが登録されていない場合、is_registered=False、masked_key=Noneを返すことを検証する。
    """
    response = await client.get("/api/v1/api-keys/status", headers=auth_bearer_headers)

    assert response.status_code == 200

    data = response.json()
    assert data["is_registered"] is False
    assert data["masked_key"] is None


@pytest.mark.asyncio
async def test_get_api_key_status_registered(
    client: AsyncClient,
    test_user: User,
    db_session: AsyncSession,
    auth_bearer_headers: dict,
):
    """
    APIキー登録済み状態の取得テスト。
    APIキーが登録されている場合、is_registered=True、masked_keyに「sk-...」形式の文字列を返すことを検証する。
    """
    # テストユーザーにAPIキーを設定
    test_user.openai_api_key_encrypted = "sk-test-key-12345678901234567890"
    db_session.add(test_user)
    await db_session.commit()

    response = await client.get("/api/v1/api-keys/status", headers=auth_bearer_headers)

    assert response.status_code == 200

    data = response.json()
    assert data["is_registered"] is True
    assert data["masked_key"] is not None
    assert data["masked_key"].startswith("sk-...")


@pytest.mark.asyncio
@patch("app.services.openai_service.OpenAIService.validate_api_key")
async def test_register_api_key_success(
    mock_validate: AsyncMock,
    client: AsyncClient,
    test_user: User,
    db_session: AsyncSession,
    auth_bearer_headers: dict,
):
    """
    APIキー登録成功テスト。
    有効なAPIキー形式を送信し、データベースに保存されることを検証する。
    OpenAI API呼び出しはモック化し、実際のAPIを呼び出さない。
    """
    # OpenAI API検証をモック化（常に成功を返す: is_valid=True, error_message=None）
    mock_validate.return_value = (True, None)

    # 有効なAPIキーフォーマット（sk-で始まり、20文字以上）
    valid_api_key = "sk-test-valid-api-key-1234567890"

    response = await client.post(
        "/api/v1/api-keys/register",
        json={"api_key": valid_api_key},
        headers=auth_bearer_headers,
    )

    # APIキー登録が成功することを検証
    assert response.status_code == 200

    data = response.json()
    assert data["is_registered"] is True
    assert data["masked_key"].startswith("sk-...")

    # データベースに保存されたことを確認
    result = await db_session.execute(select(User).where(User.id == test_user.id))
    user = result.scalar_one_or_none()
    assert user is not None
    assert user.openai_api_key_encrypted == valid_api_key

    # モックが呼び出されたことを確認
    mock_validate.assert_called_once_with(valid_api_key)


@pytest.mark.asyncio
async def test_register_api_key_invalid_format(
    client: AsyncClient, test_user: User, auth_bearer_headers: dict
):
    """
    APIキー登録失敗テスト（無効な形式）。
    20文字未満のAPIキーを送信し、バリデーションエラーが返されることを検証する。
    """
    # 無効なAPIキーフォーマット（短い）
    invalid_api_key = "sk-short"

    response = await client.post(
        "/api/v1/api-keys/register",
        json={"api_key": invalid_api_key},
        headers=auth_bearer_headers,
    )

    # Pydanticバリデーションエラー
    assert response.status_code == 422


@pytest.mark.asyncio
@patch("app.services.openai_service.OpenAIService.validate_api_key")
async def test_update_api_key_success(
    mock_validate: AsyncMock,
    client: AsyncClient,
    test_user: User,
    db_session: AsyncSession,
    auth_bearer_headers: dict,
):
    """
    APIキー更新成功テスト。
    既存のAPIキーを新しいAPIキーで更新し、データベースに反映されることを検証する。
    OpenAI API呼び出しはモック化し、実際のAPIを呼び出さない。
    """
    # OpenAI API検証をモック化（常に成功を返す: is_valid=True, error_message=None）
    mock_validate.return_value = (True, None)

    # 既存のAPIキーを設定
    old_api_key = "sk-old-api-key-12345678901234567890"
    test_user.openai_api_key_encrypted = old_api_key
    db_session.add(test_user)
    await db_session.commit()

    # 新しいAPIキー
    new_api_key = "sk-new-api-key-12345678901234567890"

    response = await client.put(
        "/api/v1/api-keys/update",
        json={"api_key": new_api_key},
        headers=auth_bearer_headers,
    )

    # APIキー更新が成功することを検証
    assert response.status_code == 200

    data = response.json()
    assert data["is_registered"] is True
    assert data["masked_key"].startswith("sk-...")

    # データベースに更新されたことを確認
    result = await db_session.execute(select(User).where(User.id == test_user.id))
    user = result.scalar_one_or_none()
    assert user is not None
    assert user.openai_api_key_encrypted == new_api_key
    assert user.openai_api_key_encrypted != old_api_key

    # モックが呼び出されたことを確認
    mock_validate.assert_called_once_with(new_api_key)


@pytest.mark.asyncio
async def test_delete_api_key_success(
    client: AsyncClient,
    test_user: User,
    db_session: AsyncSession,
    auth_bearer_headers: dict,
):
    """
    APIキー削除成功テスト。
    登録済みのAPIキーを削除し、データベースからNULLに設定されることを検証する。
    """
    # テストユーザーにAPIキーを設定
    test_user.openai_api_key_encrypted = "sk-test-key-12345678901234567890"
    db_session.add(test_user)
    await db_session.commit()

    response = await client.delete(
        "/api/v1/api-keys/delete", headers=auth_bearer_headers
    )

    # DELETEエンドポイントはJsonResponseを返すため200
    assert response.status_code == 200

    # レスポンスの内容を検証
    data = response.json()
    assert data["is_registered"] is False
    assert data["masked_key"] is None

    # データベースから削除されたことを確認
    result = await db_session.execute(select(User).where(User.id == test_user.id))
    user = result.scalar_one_or_none()
    assert user is not None
    assert user.openai_api_key_encrypted is None


@pytest.mark.asyncio
async def test_api_key_masked_correctly(
    client: AsyncClient,
    test_user: User,
    db_session: AsyncSession,
    auth_bearer_headers: dict,
):
    """
    APIキーマスク表示テスト。
    登録されたAPIキーが正しくマスク表示（sk-...abc）されることを検証する。
    """
    # テストユーザーにAPIキーを設定（末尾3文字が「xyz」）
    test_user.openai_api_key_encrypted = "sk-test-key-1234567890xyz"
    db_session.add(test_user)
    await db_session.commit()

    response = await client.get("/api/v1/api-keys/status", headers=auth_bearer_headers)

    assert response.status_code == 200

    data = response.json()
    assert data["is_registered"] is True
    assert data["masked_key"] == "sk-...xyz"


@pytest.mark.asyncio
async def test_unauthorized_access_without_cookie(client: AsyncClient):
    """
    未認証アクセステスト。
    認証トークン無しでAPIキー管理エンドポイントにアクセスした場合、
    401 Unauthorized または 403 Forbidden が返されることを検証する。
    FastAPIのHTTPBearerは認証トークンがない場合403を返す。
    """
    # 認証トークン無しでアクセス
    response = await client.get("/api/v1/api-keys/status")

    # HTTPBearerは認証トークンがない場合403を返す
    assert response.status_code in [401, 403]


@pytest.mark.asyncio
async def test_delete_api_key_not_registered(
    client: AsyncClient, test_user: User, auth_bearer_headers: dict
):
    """
    APIキー削除テスト（未登録状態）。
    APIキーが登録されていない状態で削除を実行しても、
    正常に完了（is_registered=False）が返されることを検証する。
    """
    # APIキーが未登録の状態で削除を実行
    response = await client.delete(
        "/api/v1/api-keys/delete", headers=auth_bearer_headers
    )

    assert response.status_code == 200

    data = response.json()
    assert data["is_registered"] is False
    assert data["masked_key"] is None


@pytest.mark.asyncio
async def test_mask_api_key_short_key(
    client: AsyncClient,
    test_user: User,
    db_session: AsyncSession,
    auth_bearer_headers: dict,
):
    """
    APIキーマスク表示テスト（短いキー）。
    3文字未満の短いAPIキーの場合、"sk-***"と表示されることを検証する。
    """
    # 非常に短いAPIキーを設定（実際には起こり得ないが、エッジケース）
    test_user.openai_api_key_encrypted = "sk"
    db_session.add(test_user)
    await db_session.commit()

    response = await client.get("/api/v1/api-keys/status", headers=auth_bearer_headers)

    assert response.status_code == 200

    data = response.json()
    assert data["is_registered"] is True
    assert data["masked_key"] == "sk-***"


@pytest.mark.asyncio
@patch("app.services.openai_service.OpenAIService.validate_api_key")
async def test_register_api_key_validation_failed(
    mock_validate: AsyncMock,
    client: AsyncClient,
    test_user: User,
    auth_bearer_headers: dict,
):
    """
    APIキー登録失敗テスト（OpenAI API検証失敗）。
    無効なAPIキーを送信した場合、検証失敗エラーが返されることを検証する。
    """
    # OpenAI API検証をモック化（検証失敗を返す）
    mock_validate.return_value = (
        False,
        "APIキーが無効です。正しいキーを入力してください。",
    )

    invalid_api_key = "sk-invalid-api-key-1234567890"

    response = await client.post(
        "/api/v1/api-keys/register",
        json={"api_key": invalid_api_key},
        headers=auth_bearer_headers,
    )

    # APIキー検証失敗のため400エラー
    assert response.status_code == 400
    assert "APIキーが無効です" in response.json()["detail"]

    # モックが呼び出されたことを確認
    mock_validate.assert_called_once_with(invalid_api_key)


@pytest.mark.asyncio
@patch("app.services.openai_service.OpenAIService.validate_api_key")
async def test_update_api_key_validation_failed(
    mock_validate: AsyncMock,
    client: AsyncClient,
    test_user: User,
    db_session: AsyncSession,
    auth_bearer_headers: dict,
):
    """
    APIキー更新失敗テスト（OpenAI API検証失敗）。
    無効なAPIキーで更新しようとした場合、検証失敗エラーが返されることを検証する。
    """
    # 既存のAPIキーを設定
    old_api_key = "sk-old-api-key-12345678901234567890"
    test_user.openai_api_key_encrypted = old_api_key
    db_session.add(test_user)
    await db_session.commit()

    # OpenAI API検証をモック化（検証失敗を返す）
    mock_validate.return_value = (
        False,
        "APIキーが無効です。正しいキーを入力してください。",
    )

    invalid_api_key = "sk-invalid-new-key-1234567890"

    response = await client.put(
        "/api/v1/api-keys/update",
        json={"api_key": invalid_api_key},
        headers=auth_bearer_headers,
    )

    # APIキー検証失敗のため400エラー
    assert response.status_code == 400
    assert "APIキーが無効です" in response.json()["detail"]

    # データベースは更新されていないことを確認
    result = await db_session.execute(select(User).where(User.id == test_user.id))
    user = result.scalar_one_or_none()
    assert user is not None
    assert user.openai_api_key_encrypted == old_api_key  # 変更されていない

    # モックが呼び出されたことを確認
    mock_validate.assert_called_once_with(invalid_api_key)
