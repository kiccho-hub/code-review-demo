"""
Message model representing individual messages in chat sessions.
"""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.models.base import Base


class Message(Base):
    """
    Message table for storing individual messages in chat sessions.

    Attributes:
        id: UUID primary key
        chat_session_id: Foreign key to chat_sessions table (CASCADE on delete)
        role: Message role ('user' or 'assistant')
        content: Message content (user: 質問 / assistant: Markdownレスポンス)
        code: Code content (user: originalCode / assistant: improvedCode)
        language: Programming language for this message
        review_perspective: Review perspective used (Phase 13で実装)
        model_name: LLM model used ('TinySwallow-1.5B' or 'GPT-4o')
        created_at: Timestamp when message was created (UTC)
        updated_at: Timestamp when message was last updated (UTC)
        deleted_at: Soft delete timestamp (NULL if not deleted)
    """

    __tablename__ = "messages"

    # SQLAlchemy 2.0スタイルの型アノテーション（型チェッカー対応）
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    chat_session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("chat_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role: Mapped[str] = mapped_column(
        String(20), nullable=False
    )  # 'user' or 'assistant'
    content: Mapped[str] = mapped_column(Text, nullable=False)
    code: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )  # user: originalCode / assistant: improvedCode
    language: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )  # 各メッセージの言語
    review_perspective: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )  # レビュー観点（Phase 13で実装）
    model_name: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )  # 'TinySwallow-1.5B' or 'GPT-4o'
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
    chat_session = relationship("ChatSession", back_populates="messages")

    def __repr__(self) -> str:
        return f"<Message(id={self.id}, role={self.role}, model={self.model_name})>"
