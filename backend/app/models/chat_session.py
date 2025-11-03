"""
ChatSession model representing code review sessions.
"""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.models.base import Base


class ChatSession(Base):
    """
    ChatSession table for storing code review sessions.

    Attributes:
        id: UUID primary key
        user_id: Foreign key to users table (CASCADE on delete)
        title: Session title/description (最初のユーザー質問の先頭50文字)
        language: Programming language (最新assistantメッセージと同期)
        model: LLM model used (最新assistantメッセージと同期)
        created_at: Timestamp when session was created (UTC)
        updated_at: Timestamp when session was last updated (UTC)
        deleted_at: Soft delete timestamp (NULL if not deleted)
    """

    __tablename__ = "chat_sessions"

    # SQLAlchemy 2.0スタイルの型アノテーション（型チェッカー対応）
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(50), nullable=False)
    language: Mapped[str | None] = mapped_column(String(50), nullable=True)
    model: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )  # 使用モデル（最新assistantメッセージと同期）
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )  # Soft delete

    # Relationships
    user = relationship("User", back_populates="chat_sessions")
    messages = relationship(
        "Message",
        back_populates="chat_session",
        cascade="all, delete-orphan",
        primaryjoin="and_(ChatSession.id == Message.chat_session_id, Message.deleted_at.is_(None))",
        foreign_keys="Message.chat_session_id",
    )

    def __repr__(self) -> str:
        return (
            f"<ChatSession(id={self.id}, title={self.title}, language={self.language})>"
        )
