"""
Message model representing individual messages in chat sessions.
"""

import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.models.base import Base


class Message(Base):
    """
    Message table for storing individual messages in chat sessions.

    Attributes:
        id: UUID primary key
        chat_session_id: Foreign key to chat_sessions table (CASCADE on delete)
        role: Message role ('user' or 'assistant')
        content: Message content (code or review text)
        model_name: LLM model used ('TinySwallow-1.5B' or 'GPT-4o')
        tokens_used: Number of tokens consumed (NULL for TinySwallow)
        created_at: Timestamp when message was created (UTC)
    """

    __tablename__ = "messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chat_session_id = Column(
        UUID(as_uuid=True),
        ForeignKey("chat_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role = Column(String(20), nullable=False)  # 'user' or 'assistant'
    content = Column(Text, nullable=False)
    model_name = Column(String(50), nullable=True)  # 'TinySwallow-1.5B' or 'GPT-4o'
    tokens_used = Column(Integer, nullable=True)
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    chat_session = relationship("ChatSession", back_populates="messages")

    def __repr__(self) -> str:
        return f"<Message(id={self.id}, role={self.role}, model={self.model_name})>"
