"""
Phase 2 データベース統合テスト。
CRUD操作、リレーションシップ、CASCADE動作をテストする。
"""

import uuid

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings
from app.models.base import Base
from app.models.chat_session import ChatSession
from app.models.message import Message
from app.models.user import User


@pytest.fixture
async def engine():
    """テスト用の非同期エンジンを作成する。"""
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
async def db_session(engine):
    """テスト用の非同期セッションを作成する。"""
    AsyncSessionLocal = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with AsyncSessionLocal() as session:
        yield session


@pytest.mark.asyncio
async def test_database_connection(db_session: AsyncSession):
    """
    データベース接続テスト。
    データベースへの接続が正常に動作することを確認する。
    """
    result = await db_session.execute(select(1))
    assert result.scalar() == 1


@pytest.mark.asyncio
async def test_create_user(db_session: AsyncSession):
    """
    ユーザー作成テスト。
    全フィールド（email, name, image, openai_api_key_encrypted）を持つユーザーを作成し、
    UUID自動生成、タイムスタンプ自動設定が正しく動作するか検証する。
    """
    user = User(
        email="test@example.com",
        name="Test User",
        image="https://example.com/avatar.png",
        openai_api_key_encrypted="sk-test-key-123",  # ローカル: 平文、本番: KMS暗号化
    )

    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)

    # UUID自動生成を検証
    assert user.id is not None
    assert isinstance(user.id, uuid.UUID)

    # フィールド値を検証
    assert user.email == "test@example.com"
    assert user.name == "Test User"
    assert user.openai_api_key_encrypted == "sk-test-key-123"

    # タイムスタンプ自動設定を検証
    assert user.created_at is not None
    assert user.updated_at is not None
    assert user.deleted_at is None


@pytest.mark.asyncio
async def test_user_email_unique_constraint(db_session: AsyncSession):
    """
    ユーザーのメールアドレス一意性制約テスト。
    同一のメールアドレスで2人のユーザーを作成しようとした際に、
    IntegrityErrorが発生することを検証する。
    """
    # 最初のユーザーを作成
    user1 = User(email="duplicate@example.com", name="User 1")
    db_session.add(user1)
    await db_session.commit()

    # 同じメールアドレスで2人目のユーザーを作成しようとする
    user2 = User(email="duplicate@example.com", name="User 2")
    db_session.add(user2)

    # IntegrityErrorが発生することを検証
    with pytest.raises(Exception):  # IntegrityError
        await db_session.commit()


@pytest.mark.asyncio
async def test_create_chat_session(db_session: AsyncSession):
    """
    チャットセッション作成テスト。
    外部キー（user_id）を持つチャットセッションを作成し、
    UUID自動生成、タイムスタンプ自動設定、外部キー参照が正しく動作するか検証する。
    """
    # まずユーザーを作成
    user = User(email="session@example.com", name="Session User")
    db_session.add(user)
    await db_session.commit()

    # チャットセッションを作成
    session = ChatSession(
        user_id=user.id,
        title="Python Code Review",
        language="python",
    )

    db_session.add(session)
    await db_session.commit()
    await db_session.refresh(session)

    # UUID自動生成を検証
    assert session.id is not None

    # フィールド値を検証
    assert str(session.user_id) == str(user.id)
    assert str(session.title) == "Python Code Review"
    assert str(session.language) == "python"

    # タイムスタンプ自動設定を検証
    assert session.created_at is not None


@pytest.mark.asyncio
async def test_create_message(db_session: AsyncSession):
    """
    メッセージ作成テスト。
    ネストされた外部キー（chat_session_id → user_id）を持つメッセージを作成し、
    UUID自動生成、タイムスタンプ自動設定、外部キー参照が正しく動作するか検証する。
    """
    # ユーザーを作成
    user = User(email="message@example.com", name="Message User")
    db_session.add(user)
    await db_session.commit()

    # チャットセッションを作成
    session = ChatSession(user_id=user.id, title="Test Session", language="javascript")
    db_session.add(session)
    await db_session.commit()

    # メッセージを作成
    message = Message(
        chat_session_id=session.id,
        role="user",
        content="function test() { return 42; }",
        code="function test() { return 42; }",
        language="javascript",
        model_name="GPT-4o",
    )

    db_session.add(message)
    await db_session.commit()
    await db_session.refresh(message)

    # UUID自動生成を検証
    assert message.id is not None

    # フィールド値を検証
    assert str(message.chat_session_id) == str(session.id)
    assert str(message.role) == "user"
    assert str(message.content) == "function test() { return 42; }"
    assert str(message.code) == "function test() { return 42; }"
    assert str(message.language) == "javascript"
    assert str(message.model_name) == "GPT-4o"


@pytest.mark.asyncio
async def test_cascade_delete_session_deletes_messages(db_session: AsyncSession):
    """
    CASCADE削除テスト（セッション削除→メッセージ削除）。
    チャットセッションを削除した際に、関連するメッセージも自動的に削除されることを検証する。
    外部キー制約のON DELETE CASCADEの動作を確認する。
    """
    # セットアップ: ユーザー、セッション、メッセージを作成
    user = User(email="cascade1@example.com", name="Cascade User 1")
    db_session.add(user)
    await db_session.commit()

    session = ChatSession(user_id=user.id, title="Test", language="python")
    db_session.add(session)
    await db_session.commit()

    message = Message(
        chat_session_id=session.id,
        role="user",
        content="print('hello')",
    )
    db_session.add(message)
    await db_session.commit()

    message_id = message.id

    # セッションを削除
    await db_session.delete(session)
    await db_session.commit()

    # メッセージも削除されたことを検証
    result = await db_session.execute(select(Message).where(Message.id == message_id))
    assert result.scalar_one_or_none() is None


@pytest.mark.asyncio
async def test_cascade_delete_user_deletes_sessions_and_messages(
    db_session: AsyncSession,
):
    """
    CASCADE削除テスト（ユーザー削除→セッション・メッセージ削除）。
    ユーザーを削除した際に、関連するチャットセッションとメッセージも自動的に削除されることを検証する。
    ネストされた外部キー制約のON DELETE CASCADEの連鎖動作を確認する。
    """
    # セットアップ: ユーザー、セッション、メッセージを作成
    user = User(email="cascade2@example.com", name="Cascade User 2")
    db_session.add(user)
    await db_session.commit()

    session = ChatSession(user_id=user.id, title="Test", language="python")
    db_session.add(session)
    await db_session.commit()

    message = Message(
        chat_session_id=session.id,
        role="assistant",
        content="Review complete",
    )
    db_session.add(message)
    await db_session.commit()

    session_id = session.id
    message_id = message.id

    # ユーザーを削除
    await db_session.delete(user)
    await db_session.commit()

    # セッションも削除されたことを検証
    result_session = await db_session.execute(
        select(ChatSession).where(ChatSession.id == session_id)
    )
    assert result_session.scalar_one_or_none() is None

    # メッセージも削除されたことを検証
    result_message = await db_session.execute(
        select(Message).where(Message.id == message_id)
    )
    assert result_message.scalar_one_or_none() is None


@pytest.mark.asyncio
async def test_relationships(db_session: AsyncSession):
    """
    ORMリレーションシップテスト。
    SQLAlchemyのリレーションシップ（user.chat_sessions、session.user）が正しく動作し、
    親子関係を双方向で参照できることを検証する。
    """
    # ユーザーとセッションを作成
    user = User(email="relations@example.com", name="Relations User")
    db_session.add(user)
    await db_session.commit()

    session = ChatSession(user_id=user.id, title="Test", language="python")
    db_session.add(session)
    await db_session.commit()

    # リレーションシップをロードするためにリフレッシュ
    await db_session.refresh(user, ["chat_sessions"])
    await db_session.refresh(session, ["user"])

    # リレーションシップが正しく動作することを検証
    # ユーザーから子のセッションにアクセス
    assert len(user.chat_sessions) == 1
    assert user.chat_sessions[0].id == session.id

    # セッションから親のユーザーにアクセス
    assert session.user.id == user.id
