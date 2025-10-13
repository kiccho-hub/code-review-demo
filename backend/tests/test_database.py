"""
Database integration tests for Phase 2.
Tests CRUD operations, relationships, and CASCADE behavior.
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
    """Create async engine for testing."""
    engine = create_async_engine(settings.DATABASE_URL, echo=True)

    # Create tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    yield engine

    # Drop tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

    await engine.dispose()


@pytest.fixture
async def db_session(engine):
    """Create async session for testing."""
    AsyncSessionLocal = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with AsyncSessionLocal() as session:
        yield session


@pytest.mark.asyncio
async def test_database_connection(db_session: AsyncSession):
    """Test database connection is working."""
    result = await db_session.execute(select(1))
    assert result.scalar() == 1


@pytest.mark.asyncio
async def test_create_user(db_session: AsyncSession):
    """Test user creation with all fields."""
    user = User(
        email="test@example.com",
        name="Test User",
        image="https://example.com/avatar.png",
        openai_api_key="sk-test-key-123",
    )

    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)

    assert user.id is not None
    assert isinstance(user.id, uuid.UUID)
    assert user.email == "test@example.com"
    assert user.name == "Test User"
    assert user.openai_api_key == "sk-test-key-123"
    assert user.created_at is not None
    assert user.updated_at is not None
    assert user.deleted_at is None


@pytest.mark.asyncio
async def test_user_email_unique_constraint(db_session: AsyncSession):
    """Test email uniqueness constraint."""
    user1 = User(email="duplicate@example.com", name="User 1")
    db_session.add(user1)
    await db_session.commit()

    user2 = User(email="duplicate@example.com", name="User 2")
    db_session.add(user2)

    with pytest.raises(Exception):  # IntegrityError
        await db_session.commit()


@pytest.mark.asyncio
async def test_create_chat_session(db_session: AsyncSession):
    """Test chat session creation with foreign key."""
    # Create user first
    user = User(email="session@example.com", name="Session User")
    db_session.add(user)
    await db_session.commit()

    # Create chat session
    session = ChatSession(
        user_id=user.id,
        title="Python Code Review",
        language="python",
    )

    db_session.add(session)
    await db_session.commit()
    await db_session.refresh(session)

    assert session.id is not None
    assert session.user_id == user.id
    assert session.title == "Python Code Review"
    assert session.language == "python"
    assert session.created_at is not None


@pytest.mark.asyncio
async def test_create_message(db_session: AsyncSession):
    """Test message creation with nested foreign keys."""
    # Create user
    user = User(email="message@example.com", name="Message User")
    db_session.add(user)
    await db_session.commit()

    # Create chat session
    session = ChatSession(user_id=user.id, title="Test Session", language="javascript")
    db_session.add(session)
    await db_session.commit()

    # Create message
    message = Message(
        chat_session_id=session.id,
        role="user",
        content="function test() { return 42; }",
        model_name="GPT-4o",
        tokens_used=15,
    )

    db_session.add(message)
    await db_session.commit()
    await db_session.refresh(message)

    assert message.id is not None
    assert message.chat_session_id == session.id
    assert message.role == "user"
    assert message.model_name == "GPT-4o"
    assert message.tokens_used == 15


@pytest.mark.asyncio
async def test_cascade_delete_session_deletes_messages(db_session: AsyncSession):
    """Test CASCADE: deleting session deletes messages."""
    # Setup: Create user, session, and message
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

    session_id = session.id
    message_id = message.id

    # Delete session
    await db_session.delete(session)
    await db_session.commit()

    # Verify message was also deleted
    result = await db_session.execute(select(Message).where(Message.id == message_id))
    assert result.scalar_one_or_none() is None


@pytest.mark.asyncio
async def test_cascade_delete_user_deletes_sessions_and_messages(
    db_session: AsyncSession,
):
    """Test CASCADE: deleting user deletes sessions and messages."""
    # Setup: Create user, session, and message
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

    user_id = user.id
    session_id = session.id
    message_id = message.id

    # Delete user
    await db_session.delete(user)
    await db_session.commit()

    # Verify session was deleted
    result_session = await db_session.execute(
        select(ChatSession).where(ChatSession.id == session_id)
    )
    assert result_session.scalar_one_or_none() is None

    # Verify message was deleted
    result_message = await db_session.execute(
        select(Message).where(Message.id == message_id)
    )
    assert result_message.scalar_one_or_none() is None


@pytest.mark.asyncio
async def test_relationships(db_session: AsyncSession):
    """Test ORM relationships work correctly."""
    # Create user with session
    user = User(email="relations@example.com", name="Relations User")
    db_session.add(user)
    await db_session.commit()

    session = ChatSession(user_id=user.id, title="Test", language="python")
    db_session.add(session)
    await db_session.commit()

    # Refresh to load relationships
    await db_session.refresh(user, ["chat_sessions"])
    await db_session.refresh(session, ["user"])

    # Test relationships
    assert len(user.chat_sessions) == 1
    assert user.chat_sessions[0].id == session.id
    assert session.user.id == user.id
