"""
User schemas for request/response validation.
"""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    """
    ユーザー作成リクエストスキーマ。
    NextAuth.jsのGoogle OAuth認証後に送信されるユーザー情報。
    """

    email: EmailStr = Field(..., description="ユーザーのメールアドレス（Google OAuth）")
    name: str = Field(..., min_length=1, max_length=100, description="ユーザー名")
    image: Optional[str] = Field(None, description="プロフィール画像URL")

    class Config:
        json_schema_extra = {
            "example": {
                "email": "user@example.com",
                "name": "山田太郎",
                "image": "https://lh3.googleusercontent.com/a/default-user",
            }
        }


class UserUpdate(BaseModel):
    """
    ユーザー更新リクエストスキーマ。
    Profileページから送信される更新情報。
    全てのフィールドはオプション（部分更新対応）。
    """

    name: Optional[str] = Field(
        None, min_length=1, max_length=100, description="ユーザー名"
    )
    image: Optional[str] = Field(None, description="プロフィール画像URL")
    openai_api_key_encrypted: Optional[str] = Field(
        None, description="OpenAI APIキー（ローカル: 平文、本番: KMS暗号化）"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "name": "山田太郎",
                "image": "https://lh3.googleusercontent.com/a/updated-user",
                "openai_api_key_encrypted": "sk-proj-new-key-123",
            }
        }


class UserResponse(BaseModel):
    """
    ユーザー情報レスポンススキーマ。
    作成または更新されたユーザー情報を返す。
    """

    id: UUID = Field(..., description="ユーザーID（UUID）")
    email: str = Field(..., description="メールアドレス")
    name: str = Field(..., description="ユーザー名")
    image: Optional[str] = Field(None, description="プロフィール画像URL")
    openai_api_key_encrypted: Optional[str] = Field(
        None,
        description="OpenAI APIキー（マスク表示、ローカル: 平文、本番: KMS暗号化）",
    )
    created_at: datetime = Field(..., description="作成日時（UTC）")
    updated_at: datetime = Field(..., description="更新日時（UTC）")

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "email": "user@example.com",
                "name": "山田太郎",
                "image": "https://lh3.googleusercontent.com/a/default-user",
                "openai_api_key_encrypted": "sk-...***xyz",
                "created_at": "2025-10-15T02:00:00Z",
                "updated_at": "2025-10-15T02:00:00Z",
            }
        }
