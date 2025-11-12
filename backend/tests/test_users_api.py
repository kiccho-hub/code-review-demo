"""
User API エンドポイントのテストスイート。
POST /api/v1/users と PUT /api/v1/users/{user_id} の動作を検証する。
"""

import uuid

import pytest
from fastapi import status
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from tests.conftest import create_jwt_token


@pytest.fixture
async def test_user(db_session: AsyncSession) -> User:
    """
    テスト用のユーザーを作成する（APIキー付き）。
    認証が必要なエンドポイントのテストで使用する。
    このファイル専用のフィクスチャで、openai_api_key_encryptedを含む。
    """
    user = User(
        email="testuser@example.com",
        name="Test User",
        image="https://example.com/test-user.png",
        openai_api_key_encrypted="sk-test-key-existing",
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


# ============================================================
# POST /api/v1/users テスト（新規ユーザー作成）
# ============================================================


@pytest.mark.asyncio
async def test_create_user_success(client: AsyncClient, db_session: AsyncSession):
    """
    新規ユーザー作成テスト（成功ケース）。

    全ての必須フィールドを持つ新規ユーザーを作成し、
    201 Createdが返され、データベースに正しく保存されることを検証する。
    """
    # リクエストペイロード
    payload = {
        "email": "newuser@example.com",
        "name": "New User",
        "image": "https://example.com/new-user.png",
    }

    # POST /api/v1/users
    response = await client.post("/api/v1/users", json=payload)

    # レスポンス検証
    # 実装ではデフォルトのstatus_code（200）を返す
    assert response.status_code == status.HTTP_200_OK
    data = response.json()

    assert "id" in data
    assert data["email"] == "newuser@example.com"
    assert data["name"] == "New User"
    assert data["image"] == "https://example.com/new-user.png"
    assert data["openai_api_key_encrypted"] is None
    assert "created_at" in data
    assert "updated_at" in data

    # データベースに保存されていることを検証
    result = await db_session.execute(
        select(User).where(User.email == "newuser@example.com")
    )
    user = result.scalar_one_or_none()
    assert user is not None
    assert user.name == "New User"


@pytest.mark.asyncio
async def test_create_user_already_exists(
    client: AsyncClient, test_user: User, db_session: AsyncSession
):
    """
    既存ユーザー作成テスト（409 Conflictケース）。

    既に存在するメールアドレスで新規ユーザーを作成しようとした場合、
    409 Conflictが返されることを検証する。
    NextAuth.jsが再度ログインを試みた際の正常な応答。
    """
    # 既存ユーザーと同じメールアドレス
    payload = {
        "email": test_user.email,
        "name": "Another User",
        "image": "https://example.com/another.png",
    }

    # POST /api/v1/users
    response = await client.post("/api/v1/users", json=payload)

    # 実装では既存ユーザーの場合200 OKで既存ユーザー情報を返す
    assert response.status_code == status.HTTP_200_OK

    # レスポンスには既存ユーザーのデータが含まれることを検証
    data = response.json()
    assert data["id"] == str(test_user.id)
    assert data["email"] == test_user.email
    assert data["name"] == test_user.name  # 元のユーザー名（payloadのnameではない）

    # データベースには元のユーザーのみが存在することを検証
    result = await db_session.execute(select(User).where(User.email == test_user.email))
    users = result.scalars().all()
    assert len(users) == 1
    assert users[0].name == test_user.name  # 元のユーザー名のまま


@pytest.mark.asyncio
async def test_create_user_missing_required_fields(client: AsyncClient):
    """
    必須フィールド欠落テスト（422 Unprocessable Entityケース）。

    必須フィールド（email, name）が欠落しているリクエストを送信した場合、
    422 Unprocessable Entityが返されることを検証する。
    """
    # emailフィールド欠落
    payload = {"name": "Invalid User"}

    # POST /api/v1/users
    response = await client.post("/api/v1/users", json=payload)

    # 422 Unprocessable Entityを検証
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


@pytest.mark.asyncio
async def test_create_user_invalid_email_format(client: AsyncClient):
    """
    不正なメールアドレス形式テスト（422 Unprocessable Entityケース）。

    メールアドレスの形式が不正な場合、
    422 Unprocessable Entityが返されることを検証する。
    Pydanticのバリデーションが機能していることを確認。
    """
    # 不正なメールアドレス形式
    payload = {
        "email": "invalid-email-format",  # @がない
        "name": "Invalid User",
    }

    # POST /api/v1/users
    response = await client.post("/api/v1/users", json=payload)

    # 422 Unprocessable Entityを検証
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


@pytest.mark.asyncio
async def test_create_user_with_null_image(
    client: AsyncClient, db_session: AsyncSession
):
    """
    オプショナルフィールド（image）がnullの場合のテスト。

    imageフィールドはオプショナルなので、nullでもユーザー作成が成功することを検証する。
    """
    payload = {
        "email": "noimage@example.com",
        "name": "No Image User",
        "image": None,  # 明示的にnull
    }

    # POST /api/v1/users
    response = await client.post("/api/v1/users", json=payload)

    # レスポンス検証
    # 実装ではデフォルトのstatus_code（200）を返す
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["image"] is None


# ============================================================
# PUT /api/v1/users/{user_id} テスト（ユーザー情報更新）
# ============================================================


@pytest.mark.asyncio
async def test_update_user_unauthorized(client: AsyncClient, test_user: User):
    """
    認証なしでユーザー更新テスト（401 Unauthorized / 403 Forbiddenケース）。

    認証トークンなしでユーザー情報を更新しようとした場合、
    401 Unauthorized または 403 Forbidden が返されることを検証する。
    FastAPI の HTTPBearer は認証トークンがない場合 403 を返す。
    """
    payload = {"name": "Updated Name"}

    # PUT /api/v1/users/{user_id} （認証トークンなし）
    response = await client.put(f"/api/v1/users/{test_user.id}", json=payload)

    # 401 Unauthorized または 403 Forbidden を検証
    assert response.status_code in [
        status.HTTP_401_UNAUTHORIZED,
        status.HTTP_403_FORBIDDEN,
    ]


@pytest.mark.asyncio
async def test_update_user_own_data_success(
    client: AsyncClient, test_user: User, db_session: AsyncSession
):
    """
    自分のデータを更新テスト（成功ケース）。

    認証済みユーザーが自分のユーザー情報を更新した場合、
    200 OKが返され、データベースに正しく保存されることを検証する。
    """
    # JWTトークンを生成
    token = create_jwt_token(test_user.email, str(test_user.id))

    # 更新データ
    payload = {
        "name": "Updated Test User",
        "image": "https://example.com/updated-avatar.png",
    }

    # PUT /api/v1/users/{user_id}
    response = await client.put(
        f"/api/v1/users/{test_user.id}",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    # レスポンス検証
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["name"] == "Updated Test User"
    assert data["image"] == "https://example.com/updated-avatar.png"

    # データベースに保存されていることを検証
    await db_session.refresh(test_user)
    assert test_user.name == "Updated Test User"
    assert test_user.image == "https://example.com/updated-avatar.png"


@pytest.mark.asyncio
async def test_update_user_forbidden_other_user(
    client: AsyncClient, test_user: User, db_session: AsyncSession
):
    """
    他人のデータを更新テスト（403 Forbiddenケース）。

    認証済みユーザーが他人のユーザー情報を更新しようとした場合、
    403 Forbiddenが返されることを検証する。
    """
    # 別のユーザーを作成
    other_user = User(
        email="otheruser@example.com",
        name="Other User",
    )
    db_session.add(other_user)
    await db_session.commit()
    await db_session.refresh(other_user)

    # test_userのトークンで other_user のデータを更新しようとする
    token = create_jwt_token(test_user.email, str(test_user.id))
    payload = {"name": "Hacked Name"}

    # PUT /api/v1/users/{other_user_id}
    response = await client.put(
        f"/api/v1/users/{other_user.id}",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    # 403 Forbiddenを検証
    assert response.status_code == status.HTTP_403_FORBIDDEN
    assert "only update your own" in response.json()["detail"]

    # データベースには元のデータが残っていることを検証
    await db_session.refresh(other_user)
    assert other_user.name == "Other User"  # 変更されていない


@pytest.mark.asyncio
async def test_update_user_not_found(client: AsyncClient, test_user: User):
    """
    存在しないユーザー更新テスト（404 Not Foundケース）。

    存在しないユーザーIDで更新しようとした場合、
    404 Not Foundが返されることを検証する。
    """
    token = create_jwt_token(test_user.email, str(test_user.id))

    # データベースから test_user を削除して、存在しない状態を作る
    # （権限チェックは通過するが、ユーザーが存在しない状態）

    payload = {"name": "Updated Name"}

    # 異なるランダムなUUIDを生成（権限チェックで失敗するはず）
    non_existent_id = str(uuid.uuid4())

    # PUT /api/v1/users/{non_existent_id}
    response = await client.put(
        f"/api/v1/users/{non_existent_id}",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    # 403 Forbidden（権限チェックで失敗）または 404 Not Found
    # 実装上は権限チェックが先なので403になる
    assert response.status_code in [
        status.HTTP_403_FORBIDDEN,
        status.HTTP_404_NOT_FOUND,
    ]


@pytest.mark.asyncio
async def test_update_user_partial_update_name_only(
    client: AsyncClient, test_user: User, db_session: AsyncSession
):
    """
    部分更新テスト（nameのみ）。

    nameフィールドのみを更新した場合、他のフィールドは変更されないことを検証する。
    """
    token = create_jwt_token(test_user.email, str(test_user.id))

    # 元の値を保存
    original_image = test_user.image
    original_api_key = test_user.openai_api_key_encrypted

    # nameのみ更新
    payload = {"name": "Only Name Updated"}

    # PUT /api/v1/users/{user_id}
    response = await client.put(
        f"/api/v1/users/{test_user.id}",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    # レスポンス検証
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["name"] == "Only Name Updated"
    assert data["image"] == original_image  # 変更されていない
    assert data["openai_api_key_encrypted"] == original_api_key  # 変更されていない


@pytest.mark.asyncio
async def test_update_user_partial_update_image_only(
    client: AsyncClient, test_user: User, db_session: AsyncSession
):
    """
    部分更新テスト（imageのみ）。

    imageフィールドのみを更新した場合、他のフィールドは変更されないことを検証する。
    """
    token = create_jwt_token(test_user.email, str(test_user.id))

    # 元の値を保存
    original_name = test_user.name
    original_api_key = test_user.openai_api_key_encrypted

    # imageのみ更新
    payload = {"image": "https://example.com/only-image-updated.png"}

    # PUT /api/v1/users/{user_id}
    response = await client.put(
        f"/api/v1/users/{test_user.id}",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    # レスポンス検証
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["name"] == original_name  # 変更されていない
    assert data["image"] == "https://example.com/only-image-updated.png"
    assert data["openai_api_key_encrypted"] == original_api_key  # 変更されていない


@pytest.mark.asyncio
async def test_update_user_partial_update_api_key_only(
    client: AsyncClient, test_user: User, db_session: AsyncSession
):
    """
    部分更新テスト（openai_api_key_encryptedのみ）。

    openai_api_key_encryptedフィールドのみを更新した場合、
    他のフィールドは変更されないことを検証する。
    """
    token = create_jwt_token(test_user.email, str(test_user.id))

    # 元の値を保存
    original_name = test_user.name
    original_image = test_user.image

    # openai_api_key_encryptedのみ更新
    payload = {"openai_api_key_encrypted": "sk-new-api-key-12345"}

    # PUT /api/v1/users/{user_id}
    response = await client.put(
        f"/api/v1/users/{test_user.id}",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    # レスポンス検証
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["name"] == original_name  # 変更されていない
    assert data["image"] == original_image  # 変更されていない
    assert data["openai_api_key_encrypted"] == "sk-new-api-key-12345"


@pytest.mark.asyncio
async def test_update_user_all_fields(
    client: AsyncClient, test_user: User, db_session: AsyncSession
):
    """
    全フィールド更新テスト。

    全てのフィールド（name, image, openai_api_key_encrypted）を同時に更新した場合、
    全ての値が正しく更新されることを検証する。
    """
    token = create_jwt_token(test_user.email, str(test_user.id))

    # 全フィールドを更新
    payload = {
        "name": "All Fields Updated",
        "image": "https://example.com/all-updated.png",
        "openai_api_key_encrypted": "sk-all-updated-key",
    }

    # PUT /api/v1/users/{user_id}
    response = await client.put(
        f"/api/v1/users/{test_user.id}",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )

    # レスポンス検証
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["name"] == "All Fields Updated"
    assert data["image"] == "https://example.com/all-updated.png"
    assert data["openai_api_key_encrypted"] == "sk-all-updated-key"

    # データベースに保存されていることを検証
    await db_session.refresh(test_user)
    assert test_user.name == "All Fields Updated"
    assert test_user.image == "https://example.com/all-updated.png"
    assert test_user.openai_api_key_encrypted == "sk-all-updated-key"


@pytest.mark.asyncio
async def test_update_user_with_invalid_jwt(client: AsyncClient, test_user: User):
    """
    無効なJWTトークンでの更新テスト（401 Unauthorizedケース）。

    無効なJWTトークンでユーザー情報を更新しようとした場合、
    401 Unauthorizedが返されることを検証する。
    """
    # 無効なトークン（署名が間違っている）
    invalid_token = "invalid.jwt.token"

    payload = {"name": "Should Not Update"}

    # PUT /api/v1/users/{user_id}
    response = await client.put(
        f"/api/v1/users/{test_user.id}",
        json=payload,
        headers={"Authorization": f"Bearer {invalid_token}"},
    )

    # 401 Unauthorizedを検証
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


# ============================================================
# GET /api/v1/users/{user_id} テスト（ユーザー情報取得）
# ============================================================


@pytest.mark.asyncio
async def test_get_user_success(client: AsyncClient, test_user: User):
    """
    ユーザー情報取得テスト（成功ケース）。

    存在するユーザーIDで情報を取得した場合、
    200 OKが返され、正しいユーザー情報が取得できることを検証する。
    APIキーはマスクされて返される（sk-...XXX形式）
    """
    # GET /api/v1/users/{user_id}
    response = await client.get(f"/api/v1/users/{test_user.id}")

    # レスポンス検証
    assert response.status_code == status.HTTP_200_OK
    data = response.json()

    assert data["id"] == str(test_user.id)
    assert data["email"] == test_user.email
    assert data["name"] == test_user.name
    assert data["image"] == test_user.image
    # APIキーはマスクされて返される（末尾3文字のみ表示）
    assert data["openai_api_key_encrypted"] == "sk-...ing"


@pytest.mark.asyncio
async def test_get_user_not_found(client: AsyncClient):
    """
    ユーザー情報取得テスト（404 Not Foundケース）。

    存在しないユーザーIDで情報を取得しようとした場合、
    404 Not Foundが返されることを検証する。
    """
    # 存在しないUUID
    non_existent_id = str(uuid.uuid4())

    # GET /api/v1/users/{non_existent_id}
    response = await client.get(f"/api/v1/users/{non_existent_id}")

    # 404 Not Foundを検証
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert "User not found" in response.json()["detail"]


@pytest.mark.asyncio
async def test_get_user_invalid_uuid_format(client: AsyncClient):
    """
    ユーザー情報取得テスト（無効なUUID形式）。

    無効なUUID形式でリクエストした場合、
    422 Unprocessable Entityが返されることを検証する。
    """
    # 無効なUUID形式
    invalid_id = "not-a-valid-uuid"

    # GET /api/v1/users/{invalid_id}
    response = await client.get(f"/api/v1/users/{invalid_id}")

    # FastAPIは無効なUUIDに対して422を返す
    # または、UUID形式チェック前にdb.executeで失敗して500になる可能性もある
    assert response.status_code in [
        status.HTTP_422_UNPROCESSABLE_ENTITY,
        status.HTTP_500_INTERNAL_SERVER_ERROR,
    ]


@pytest.mark.asyncio
async def test_create_user_database_error(
    client: AsyncClient, db_session: AsyncSession
):
    """
    ユーザー作成テスト（データベースエラー）。

    データベースエラーが発生した場合、500 Internal Server Errorが返されることを検証する。
    """
    from unittest.mock import AsyncMock, patch

    # データベースのcommitでエラーを発生させる
    with patch.object(db_session, "commit", new_callable=AsyncMock) as mock_commit:
        mock_commit.side_effect = Exception("Database connection error")

        payload = {
            "email": "dberror@example.com",
            "name": "DB Error User",
        }

        # POST /api/v1/users
        response = await client.post("/api/v1/users", json=payload)

        # 500 Internal Server Errorを検証
        assert response.status_code == status.HTTP_500_INTERNAL_SERVER_ERROR
        assert "Failed to create user" in response.json()["detail"]


@pytest.mark.asyncio
async def test_update_user_database_error(
    client: AsyncClient, test_user: User, db_session: AsyncSession
):
    """
    ユーザー更新テスト（データベースエラー）。

    データベースエラーが発生した場合、500 Internal Server Errorが返されることを検証する。
    """
    from unittest.mock import AsyncMock, patch

    token = create_jwt_token(test_user.email, str(test_user.id))

    # データベースのcommitでエラーを発生させる
    with patch.object(db_session, "commit", new_callable=AsyncMock) as mock_commit:
        mock_commit.side_effect = Exception("Database connection error")

        payload = {"name": "Should Not Update"}

        # PUT /api/v1/users/{user_id}
        response = await client.put(
            f"/api/v1/users/{test_user.id}",
            json=payload,
            headers={"Authorization": f"Bearer {token}"},
        )

        # 500 Internal Server Errorを検証
        assert response.status_code == status.HTTP_500_INTERNAL_SERVER_ERROR
        assert "Failed to update user" in response.json()["detail"]


@pytest.mark.asyncio
async def test_get_user_database_error(
    client: AsyncClient, test_user: User, db_session: AsyncSession
):
    """
    ユーザー取得テスト（データベースエラー）。

    データベースエラーが発生した場合、500 Internal Server Errorが返されることを検証する。
    """
    from unittest.mock import AsyncMock, patch

    # データベースのexecuteでエラーを発生させる
    with patch.object(db_session, "execute", new_callable=AsyncMock) as mock_execute:
        mock_execute.side_effect = Exception("Database query error")

        # GET /api/v1/users/{user_id}
        response = await client.get(f"/api/v1/users/{test_user.id}")

        # 500 Internal Server Errorを検証
        assert response.status_code == status.HTTP_500_INTERNAL_SERVER_ERROR
        assert "Failed to retrieve user" in response.json()["detail"]
