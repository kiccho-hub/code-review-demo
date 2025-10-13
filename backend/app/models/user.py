"""
User model representing application users.
"""

import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.models.base import Base


class User(Base):
    """
    User table for storing user information.

    Attributes:
        id: UUID primary key
        email: Unique email address (indexed)
        name: User's display name
        image: Profile image URL
        openai_api_key: OpenAI API key (plaintext for MVP, will be encrypted in Phase 20)
        created_at: Timestamp when record was created (UTC)
        updated_at: Timestamp when record was last updated (UTC)
        deleted_at: Soft delete timestamp (NULL if not deleted)
    """

    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    image = Column(Text, nullable=True)
    openai_api_key = Column(Text, nullable=True)  # MVP: plaintext storage
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    deleted_at = Column(DateTime(timezone=True), nullable=True)  # Soft delete

    # Relationships
    chat_sessions = relationship(
        "ChatSession", back_populates="user", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<User(id={self.id}, email={self.email}, name={self.name})>"
