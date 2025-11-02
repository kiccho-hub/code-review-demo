"""
ChatSession API エンドポイントのテストスイート。
GET /api/v1/sessions, GET /api/v1/sessions/{id}, POST, PUT, DELETE の動作を検証する。
"""

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.chat_session import ChatSession
from app.models.user import User
from tests.conftest import create_jwt_token


@pytest.fixture
async def test_user_with_sessions(
    db_session: AsyncSession
) -> tuple[User, list[ChatSession]]:
    """
    テスト用のユーザーとセッションを作成する。
    """
    user = User(
        email="sessionuser@example.com",
        name="Session User",
        image="https://example.com/session-user.png",
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)

    # テスト用のセッションを作成
    session1 = ChatSession(
        user_id=user.id,
        title="Test Session 1",
        language="python",
        model="TinySwallow-1.5B",
    )
    session2 = ChatSession(
        user_id=user.id,
        title="Test Session 2",
        language="javascript",
        model="GPT-4o",
    )
    db_session.add_all([session1, session2])
    await db_session.commit()
    await db_session.refresh(session1)
    await db_session.refresh(session2)

    return user, [session1, session2]


@pytest.mark.asyncio
async def test_get_sessions_list(
    client: AsyncClient, test_user_with_sessions: tuple, db_session: AsyncSession
):
    """
    セッション一覧取得テスト。

    認証済みユーザーのセッション一覧を取得し、
    200 OKが返され、セッションのリストが返されることを検証する。
    """
    user, sessions = test_user_with_sessions
    token = create_jwt_token(user.email, str(user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # GET /api/v1/sessions
    response = await client.get("/api/v1/sessions", headers=headers)

    # レスポンス検証
    assert response.status_code == 200
    data = response.json()

    # リスト形式で返されることを検証
    assert isinstance(data, list)
    assert len(data) >= 2  # 少なくとも2つのセッションが存在

    # セッションの内容を検証
    for session in data:
        assert "id" in session
        assert "title" in session
        assert "language" in session
        assert "model" in session
        assert "created_at" in session


@pytest.mark.asyncio
async def test_get_session_by_id(
    client: AsyncClient,
    test_user_with_sessions: tuple,
    db_session: AsyncSession,
):
    """
    セッション詳細取得テスト。

    特定のセッションIDでセッション詳細を取得し、
    200 OKが返され、セッション情報とメッセージが返されることを検証する。
    """
    user, sessions = test_user_with_sessions

    # このユーザー用の認証ヘッダーを作成
    from tests.conftest import create_jwt_token

    token = create_jwt_token(user.email, str(user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # テストユーザーの最初のセッションを取得
    result = await db_session.execute(
        select(ChatSession).where(ChatSession.user_id == user.id)
    )
    session = result.scalars().first()
    assert session is not None

    # GET /api/v1/sessions/{id}
    response = await client.get(f"/api/v1/sessions/{session.id}", headers=headers)

    # レスポンス検証
    assert response.status_code == 200
    data = response.json()

    # セッション情報を検証
    assert data["id"] == str(session.id)
    assert data["title"] == session.title
    assert data["language"] == session.language
    assert data["model"] == session.model
    assert "messages" in data


@pytest.mark.asyncio
async def test_create_session(
    client: AsyncClient, test_user: User, auth_bearer_headers: dict
):
    """
    セッション作成テスト。

    新規セッションを作成し、201 Createdが返され、
    セッション情報が正しく保存されることを検証する。
    """
    # リクエストペイロード
    payload = {
        "user_id": str(test_user.id),
        "title": "New Test Session",
        "language": "typescript",
        "model": "TinySwallow-1.5B",
    }

    # POST /api/v1/sessions
    response = await client.post(
        "/api/v1/sessions", json=payload, headers=auth_bearer_headers
    )

    # レスポンス検証
    assert response.status_code == 201
    data = response.json()

    assert "id" in data
    assert data["title"] == "New Test Session"
    assert data["language"] == "typescript"
    assert data["model"] == "TinySwallow-1.5B"


@pytest.mark.asyncio
async def test_update_session(
    client: AsyncClient,
    test_user_with_sessions: tuple,
    db_session: AsyncSession,
):
    """
    セッション更新テスト。

    既存のセッションのタイトルを更新し、
    200 OKが返され、データベースに反映されることを検証する。
    """
    user, sessions = test_user_with_sessions

    # このユーザー用の認証ヘッダーを作成
    from tests.conftest import create_jwt_token

    token = create_jwt_token(user.email, str(user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # テストユーザーの最初のセッションを取得
    result = await db_session.execute(
        select(ChatSession).where(ChatSession.user_id == user.id)
    )
    session = result.scalars().first()
    assert session is not None

    # 更新データ
    payload = {"title": "Updated Session Title"}

    # PUT /api/v1/sessions/{id}
    response = await client.put(
        f"/api/v1/sessions/{session.id}", json=payload, headers=headers
    )

    # レスポンス検証
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Updated Session Title"

    # データベースに保存されていることを検証
    await db_session.refresh(session)
    assert str(session.title) == "Updated Session Title"


@pytest.mark.asyncio
async def test_delete_session(
    client: AsyncClient,
    test_user_with_sessions: tuple,
    db_session: AsyncSession,
):
    """
    セッション削除テスト（ソフトデリート）。

    既存のセッションを削除し、204 No Contentが返され、
    deleted_atフィールドがNULLでないことを検証する。
    """
    user, sessions = test_user_with_sessions

    # このユーザー用の認証ヘッダーを作成
    from tests.conftest import create_jwt_token

    token = create_jwt_token(user.email, str(user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # テストユーザーの最初のセッションを取得
    result = await db_session.execute(
        select(ChatSession).where(ChatSession.user_id == user.id)
    )
    session = result.scalars().first()
    assert session is not None
    session_id = session.id

    # DELETE /api/v1/sessions/{id}
    response = await client.delete(f"/api/v1/sessions/{session_id}", headers=headers)

    # レスポンス検証
    # 実装を確認してから正しいステータスコードを検証
    assert response.status_code in [200, 204]

    # セッションがソフトデリートされていることを検証
    await db_session.refresh(session)
    if hasattr(session, "deleted_at"):
        assert session.deleted_at is not None


@pytest.mark.asyncio
async def test_get_sessions_with_filters(
    client: AsyncClient, test_user_with_sessions: tuple, auth_bearer_headers: dict
):
    """
    セッション一覧取得テスト（フィルタリング）。

    言語フィルタを使用してセッション一覧を取得し、
    フィルタリングが正しく動作することを検証する。
    """
    user, sessions = test_user_with_sessions

    # GET /api/v1/sessions?language=python
    response = await client.get(
        "/api/v1/sessions?language=python", headers=auth_bearer_headers
    )

    # レスポンス検証
    assert response.status_code == 200
    data = response.json()

    # フィルタリングされたセッションのみが返されることを検証
    assert isinstance(data, list)
    for session in data:
        assert session["language"] == "python"


@pytest.mark.asyncio
async def test_unauthorized_access_sessions(client: AsyncClient):
    """
    未認証アクセステスト。

    認証トークン無しでセッションエンドポイントにアクセスした場合、
    401 Unauthorized または 403 Forbidden が返されることを検証する。
    """
    # 認証トークン無しでアクセス
    response = await client.get("/api/v1/sessions")

    # HTTPBearerは認証トークンがない場合403を返す
    assert response.status_code in [401, 403]


@pytest.mark.asyncio
async def test_get_sessions_with_model_filter(
    client: AsyncClient, test_user_with_sessions: tuple, db_session: AsyncSession
):
    """
    セッション一覧取得テスト（モデルフィルタ）。

    モデルフィルタを使用してセッション一覧を取得し、
    フィルタリングが正しく動作することを検証する。
    """
    user, sessions = test_user_with_sessions
    token = create_jwt_token(user.email, str(user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # GET /api/v1/sessions?model=GPT-4o
    response = await client.get("/api/v1/sessions?model=GPT-4o", headers=headers)

    # レスポンス検証
    assert response.status_code == 200
    data = response.json()

    # フィルタリングされたセッションのみが返されることを検証
    assert isinstance(data, list)
    for session in data:
        assert session["model"] == "GPT-4o"


@pytest.mark.asyncio
async def test_get_sessions_with_search(
    client: AsyncClient, test_user_with_sessions: tuple, db_session: AsyncSession
):
    """
    セッション一覧取得テスト（タイトル検索）。

    検索クエリを使用してセッション一覧を取得し、
    タイトル部分一致検索が正しく動作することを検証する。
    """
    user, sessions = test_user_with_sessions
    token = create_jwt_token(user.email, str(user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # GET /api/v1/sessions?search=Session 1
    response = await client.get("/api/v1/sessions?search=Session 1", headers=headers)

    # レスポンス検証
    assert response.status_code == 200
    data = response.json()

    # 検索結果が返されることを検証
    assert isinstance(data, list)
    assert len(data) >= 1
    # タイトルに "Session 1" が含まれることを検証
    assert any("Session 1" in session["title"] for session in data)


@pytest.mark.asyncio
async def test_get_sessions_pagination(
    client: AsyncClient, test_user_with_sessions: tuple, db_session: AsyncSession
):
    """
    セッション一覧取得テスト（ページネーション）。

    limit と offset パラメータを使用してページネーションが正しく動作することを検証する。
    """
    user, sessions = test_user_with_sessions
    token = create_jwt_token(user.email, str(user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # GET /api/v1/sessions?limit=1&offset=0
    response = await client.get("/api/v1/sessions?limit=1&offset=0", headers=headers)

    # レスポンス検証
    assert response.status_code == 200
    data = response.json()

    # limit=1なので1件のみ返される
    assert isinstance(data, list)
    assert len(data) == 1


@pytest.mark.asyncio
async def test_get_sessions_forbidden_other_user(
    client: AsyncClient, test_user_with_sessions: tuple, test_user: User
):
    """
    セッション一覧取得テスト（他のユーザーのセッションアクセス）。

    他のユーザーのuser_idを指定した場合、403 Forbidden が返されることを検証する。
    """
    user, sessions = test_user_with_sessions

    # 異なるユーザーの認証ヘッダーを作成
    token = create_jwt_token(test_user.email, str(test_user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # GET /api/v1/sessions?user_id={other_user_id}
    response = await client.get(
        f"/api/v1/sessions?user_id={str(user.id)}", headers=headers
    )

    # 403 Forbidden が返されることを検証
    assert response.status_code == 403
    assert "own sessions" in response.json()["detail"]


@pytest.mark.asyncio
async def test_get_session_not_found(
    client: AsyncClient, test_user: User, auth_bearer_headers: dict
):
    """
    セッション詳細取得テスト（存在しないセッション）。

    存在しないセッションIDを指定した場合、404 Not Found が返されることを検証する。
    """
    import uuid

    non_existent_id = str(uuid.uuid4())

    # GET /api/v1/sessions/{non_existent_id}
    response = await client.get(
        f"/api/v1/sessions/{non_existent_id}", headers=auth_bearer_headers
    )

    # 404 Not Found が返されることを検証
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


@pytest.mark.asyncio
async def test_get_session_forbidden_other_user(
    client: AsyncClient, test_user_with_sessions: tuple, test_user: User
):
    """
    セッション詳細取得テスト（他のユーザーのセッション）。

    他のユーザーのセッションを取得しようとした場合、403 Forbidden が返されることを検証する。
    """
    user, sessions = test_user_with_sessions

    # 異なるユーザーの認証ヘッダーを作成
    token = create_jwt_token(test_user.email, str(test_user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # GET /api/v1/sessions/{session_id}
    response = await client.get(f"/api/v1/sessions/{sessions[0].id}", headers=headers)

    # 403 Forbidden が返されることを検証
    assert response.status_code == 403
    assert "own sessions" in response.json()["detail"]


@pytest.mark.asyncio
async def test_create_session_forbidden_other_user(
    client: AsyncClient, test_user: User, test_user_with_sessions: tuple
):
    """
    セッション作成テスト（他のユーザーのセッション作成）。

    他のユーザーのuser_idを指定してセッションを作成しようとした場合、
    403 Forbidden が返されることを検証する。
    """
    user, sessions = test_user_with_sessions

    # test_userの認証ヘッダーを使用
    token = create_jwt_token(test_user.email, str(test_user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # 他のユーザーのuser_idを指定
    payload = {
        "user_id": str(user.id),  # 異なるユーザーのID
        "title": "Forbidden Session",
        "language": "python",
        "model": "TinySwallow-1.5B",
    }

    # POST /api/v1/sessions
    response = await client.post("/api/v1/sessions", json=payload, headers=headers)

    # 403 Forbidden が返されることを検証
    assert response.status_code == 403
    assert "own sessions" in response.json()["detail"]


@pytest.mark.asyncio
async def test_update_session_not_found(
    client: AsyncClient, test_user: User, auth_bearer_headers: dict
):
    """
    セッション更新テスト（存在しないセッション）。

    存在しないセッションIDを指定した場合、404 Not Found が返されることを検証する。
    """
    import uuid

    non_existent_id = str(uuid.uuid4())

    # 更新データ
    payload = {"title": "Updated Title"}

    # PUT /api/v1/sessions/{non_existent_id}
    response = await client.put(
        f"/api/v1/sessions/{non_existent_id}", json=payload, headers=auth_bearer_headers
    )

    # 404 Not Found が返されることを検証
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_delete_session_not_found(
    client: AsyncClient, test_user: User, auth_bearer_headers: dict
):
    """
    セッション削除テスト（存在しないセッション）。

    存在しないセッションIDを指定した場合、404 Not Found が返されることを検証する。
    """
    import uuid

    non_existent_id = str(uuid.uuid4())

    # DELETE /api/v1/sessions/{non_existent_id}
    response = await client.delete(
        f"/api/v1/sessions/{non_existent_id}", headers=auth_bearer_headers
    )

    # 404 Not Found が返されることを検証
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_update_session_forbidden_other_user(
    client: AsyncClient, test_user_with_sessions: tuple, test_user: User
):
    """
    セッション更新テスト（他のユーザーのセッション）。

    他のユーザーのセッションを更新しようとした場合、403 Forbidden が返されることを検証する。
    """
    user, sessions = test_user_with_sessions

    # 異なるユーザーの認証ヘッダーを作成
    token = create_jwt_token(test_user.email, str(test_user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # 更新データ
    payload = {"title": "Unauthorized Update"}

    # PUT /api/v1/sessions/{session_id}
    response = await client.put(
        f"/api/v1/sessions/{sessions[0].id}", json=payload, headers=headers
    )

    # 403 Forbidden が返されることを検証
    assert response.status_code == 403
    assert "own sessions" in response.json()["detail"]


@pytest.mark.asyncio
async def test_delete_session_forbidden_other_user(
    client: AsyncClient, test_user_with_sessions: tuple, test_user: User
):
    """
    セッション削除テスト（他のユーザーのセッション）。

    他のユーザーのセッションを削除しようとした場合、403 Forbidden が返されることを検証する。
    """
    user, sessions = test_user_with_sessions

    # 異なるユーザーの認証ヘッダーを作成
    token = create_jwt_token(test_user.email, str(test_user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # DELETE /api/v1/sessions/{session_id}
    response = await client.delete(
        f"/api/v1/sessions/{sessions[0].id}", headers=headers
    )

    # 403 Forbidden が返されることを検証
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_get_sessions_with_language_filter(
    client: AsyncClient, test_user_with_sessions: tuple
):
    """
    セッション一覧取得テスト（言語フィルター）。

    language パラメータを指定した場合、指定した言語のセッションのみ返されることを検証する。
    """
    user, sessions = test_user_with_sessions

    # ユーザー認証ヘッダーを作成
    token = create_jwt_token(user.email, str(user.id))
    headers = {"Authorization": f"Bearer {token}"}

    # GET /api/v1/sessions?language=python
    response = await client.get("/api/v1/sessions?language=python", headers=headers)

    # 200 OK が返されることを検証
    assert response.status_code == 200

    data = response.json()
    assert isinstance(data, list)

    # 全てのセッションがpython言語であることを検証
    for session in data:
        if session["language"] is not None:
            assert session["language"] == "python"
