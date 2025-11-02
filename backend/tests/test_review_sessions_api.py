"""
Review Session API エンドポイントのテストスイート。
POST /api/v1/sessions/review の動作を検証する。
"""

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.chat_session import ChatSession
from app.models.message import Message
from app.models.user import User


@pytest.mark.asyncio
async def test_create_review_session_success(
    client: AsyncClient,
    test_user: User,
    auth_bearer_headers: dict,
    db_session: AsyncSession,
):
    """
    レビューセッション作成テスト（成功）。

    セッション + userメッセージ + assistantメッセージを一括作成し、
    201 Createdが返され、データベースに正しく保存されることを検証する。
    """
    # リクエストペイロード
    payload = {
        "title": "JavaScriptコードレビュー",
        "user_message": {
            "content": "以下のJavaScriptコードをレビューしてください",
            "code": "const add = (a, b) => a + b;",
            "language": "javascript",
        },
        "assistant_message": {
            "content": "## 📋 分析概要\n良好なコードです。",
            "code": "const add = (a: number, b: number): number => a + b;",
            "model_name": "tinyswallow",
            "language": "javascript",
        },
    }

    # POST /api/v1/sessions/review
    response = await client.post(
        "/api/v1/sessions/review", json=payload, headers=auth_bearer_headers
    )

    # レスポンス検証
    assert response.status_code == 201
    data = response.json()

    assert "session_id" in data
    assert "user_message_id" in data
    assert "assistant_message_id" in data
    assert "created_at" in data

    # データベースに保存されていることを検証
    session_id = data["session_id"]
    user_message_id = data["user_message_id"]
    assistant_message_id = data["assistant_message_id"]

    # セッション確認
    session_result = await db_session.execute(
        select(ChatSession).where(ChatSession.id == session_id)
    )
    session = session_result.scalar_one_or_none()
    assert session is not None
    assert str(session.title) == "JavaScriptコードレビュー"
    assert str(session.language) == "javascript"
    assert str(session.model) == "tinyswallow"
    assert str(session.user_id) == str(test_user.id)

    # userメッセージ確認
    user_msg_result = await db_session.execute(
        select(Message).where(Message.id == user_message_id)
    )
    user_msg = user_msg_result.scalar_one_or_none()
    assert user_msg is not None
    assert str(user_msg.role) == "user"
    assert str(user_msg.content) == "以下のJavaScriptコードをレビューしてください"
    assert str(user_msg.code) == "const add = (a, b) => a + b;"
    assert str(user_msg.language) == "javascript"
    assert str(user_msg.chat_session_id) == str(session.id)

    # assistantメッセージ確認
    assistant_msg_result = await db_session.execute(
        select(Message).where(Message.id == assistant_message_id)
    )
    assistant_msg = assistant_msg_result.scalar_one_or_none()
    assert assistant_msg is not None
    assert str(assistant_msg.role) == "assistant"
    assert "分析概要" in str(assistant_msg.content)
    assert (
        str(assistant_msg.code)
        == "const add = (a: number, b: number): number => a + b;"
    )
    assert str(assistant_msg.model_name) == "tinyswallow"
    assert str(assistant_msg.language) == "javascript"
    assert str(assistant_msg.chat_session_id) == str(session.id)


@pytest.mark.asyncio
async def test_create_review_session_without_auth(client: AsyncClient):
    """
    レビューセッション作成テスト（認証なし）。

    認証トークン無しでアクセスした場合、
    401 Unauthorized または 403 Forbidden が返されることを検証する。
    """
    payload = {
        "title": "JavaScriptコードレビュー",
        "user_message": {
            "content": "レビューしてください",
            "code": "const test = 1;",
            "language": "javascript",
        },
        "assistant_message": {
            "content": "レビュー結果",
            "code": None,
            "model_name": "tinyswallow",
            "language": "javascript",
        },
    }

    # POST /api/v1/sessions/review（認証なし）
    response = await client.post("/api/v1/sessions/review", json=payload)

    # 401 Unauthorized または 403 Forbidden が返されることを検証
    assert response.status_code in [401, 403]


@pytest.mark.asyncio
async def test_create_review_session_missing_required_fields(
    client: AsyncClient, auth_bearer_headers: dict
):
    """
    レビューセッション作成テスト（必須フィールド欠如）。

    titleフィールドが欠けている場合、422 Unprocessable Entity が返されることを検証する。
    """
    payload = {
        # "title" が欠如
        "user_message": {
            "content": "レビューしてください",
            "code": "const test = 1;",
            "language": "javascript",
        },
        "assistant_message": {
            "content": "レビュー結果",
            "code": None,
            "model_name": "tinyswallow",
            "language": "javascript",
        },
    }

    # POST /api/v1/sessions/review
    response = await client.post(
        "/api/v1/sessions/review", json=payload, headers=auth_bearer_headers
    )

    # 422 Unprocessable Entity が返されることを検証
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_create_review_session_title_too_long(
    client: AsyncClient, auth_bearer_headers: dict
):
    """
    レビューセッション作成テスト（タイトル長すぎ）。

    titleが50文字を超える場合、422 Unprocessable Entity が返されることを検証する。
    """
    long_title = "a" * 51  # 51文字

    payload = {
        "title": long_title,
        "user_message": {
            "content": "レビューしてください",
            "code": "const test = 1;",
            "language": "javascript",
        },
        "assistant_message": {
            "content": "レビュー結果",
            "code": None,
            "model_name": "tinyswallow",
            "language": "javascript",
        },
    }

    # POST /api/v1/sessions/review
    response = await client.post(
        "/api/v1/sessions/review", json=payload, headers=auth_bearer_headers
    )

    # 422 Unprocessable Entity が返されることを検証
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_create_review_session_without_code(
    client: AsyncClient, auth_bearer_headers: dict
):
    """
    レビューセッション作成テスト（コード欠如）。

    user_message.codeが欠けている場合、422 Unprocessable Entity が返されることを検証する。
    """
    payload = {
        "title": "テストセッション",
        "user_message": {
            "content": "レビューしてください",
            # "code" が欠如
            "language": "javascript",
        },
        "assistant_message": {
            "content": "レビュー結果",
            "code": None,
            "model_name": "tinyswallow",
            "language": "javascript",
        },
    }

    # POST /api/v1/sessions/review
    response = await client.post(
        "/api/v1/sessions/review", json=payload, headers=auth_bearer_headers
    )

    # 422 Unprocessable Entity が返されることを検証
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_create_review_session_empty_content(
    client: AsyncClient, auth_bearer_headers: dict
):
    """
    レビューセッション作成テスト（空のコンテンツ）。

    user_message.contentが空文字の場合、422 Unprocessable Entity が返されることを検証する。
    """
    payload = {
        "title": "テストセッション",
        "user_message": {
            "content": "",  # 空文字
            "code": "const test = 1;",
            "language": "javascript",
        },
        "assistant_message": {
            "content": "レビュー結果",
            "code": None,
            "model_name": "tinyswallow",
            "language": "javascript",
        },
    }

    # POST /api/v1/sessions/review
    response = await client.post(
        "/api/v1/sessions/review", json=payload, headers=auth_bearer_headers
    )

    # 422 Unprocessable Entity が返されることを検証
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_append_messages_success(
    client: AsyncClient,
    test_user: User,
    auth_bearer_headers: dict,
    db_session: AsyncSession,
):
    """
    メッセージ追加テスト（成功）。

    既存セッションにuserメッセージ + assistantメッセージを追加し、
    201 Createdが返され、データベースに正しく保存されることを検証する。
    """
    # 先に review session を作成
    create_payload = {
        "title": "初回セッション",
        "user_message": {
            "content": "最初の質問",
            "code": "const a = 1;",
            "language": "javascript",
        },
        "assistant_message": {
            "content": "最初のレビュー",
            "code": "const a: number = 1;",
            "model_name": "tinyswallow",
            "language": "javascript",
        },
    }

    create_response = await client.post(
        "/api/v1/sessions/review", json=create_payload, headers=auth_bearer_headers
    )
    assert create_response.status_code == 201
    session_id = create_response.json()["session_id"]

    # メッセージ追加
    append_payload = {
        "user_message": {
            "content": "2回目の質問",
            "code": "const b = 2;",
            "language": "javascript",
        },
        "assistant_message": {
            "content": "2回目のレビュー",
            "code": "const b: number = 2;",
            "model_name": "gpt-4o",
            "language": "javascript",
        },
    }

    # POST /api/v1/sessions/{session_id}/messages
    response = await client.post(
        f"/api/v1/sessions/{session_id}/messages",
        json=append_payload,
        headers=auth_bearer_headers,
    )

    # レスポンス検証
    assert response.status_code == 200  # append endpoint returns 200 OK
    data = response.json()

    assert "session_id" in data
    assert "user_message_id" in data
    assert "assistant_message_id" in data
    assert data["session_id"] == session_id

    # データベース検証: メッセージが追加されていることを確認
    user_msg_id = data["user_message_id"]
    assistant_msg_id = data["assistant_message_id"]

    user_msg_result = await db_session.execute(
        select(Message).where(Message.id == user_msg_id)
    )
    user_msg = user_msg_result.scalar_one_or_none()
    assert user_msg is not None
    assert str(user_msg.content) == "2回目の質問"
    assert str(user_msg.role) == "user"

    assistant_msg_result = await db_session.execute(
        select(Message).where(Message.id == assistant_msg_id)
    )
    assistant_msg = assistant_msg_result.scalar_one_or_none()
    assert assistant_msg is not None
    assert str(assistant_msg.content) == "2回目のレビュー"
    assert str(assistant_msg.model_name) == "gpt-4o"
    assert str(assistant_msg.role) == "assistant"


@pytest.mark.asyncio
async def test_append_messages_session_not_found(
    client: AsyncClient, auth_bearer_headers: dict
):
    """
    メッセージ追加テスト（存在しないセッション）。

    存在しないセッションIDを指定した場合、404 Not Found が返されることを検証する。
    """
    import uuid

    non_existent_id = str(uuid.uuid4())

    payload = {
        "user_message": {
            "content": "質問",
            "code": "const test = 1;",
            "language": "javascript",
        },
        "assistant_message": {
            "content": "レビュー",
            "code": None,
            "model_name": "tinyswallow",
            "language": "javascript",
        },
    }

    # POST /api/v1/sessions/{non_existent_id}/messages
    response = await client.post(
        f"/api/v1/sessions/{non_existent_id}/messages",
        json=payload,
        headers=auth_bearer_headers,
    )

    # 404 Not Found が返されることを検証
    assert response.status_code == 404
