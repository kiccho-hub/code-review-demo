"""
ChatSession schemas for request/response validation.
"""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ChatSessionCreate(BaseModel):
    """
    チャットセッション作成リクエストスキーマ。
    /newページでコードレビュー実行時に送信される。
    """

    user_id: UUID = Field(..., description="ユーザーID（UUID）")
    title: str = Field(..., min_length=1, max_length=200, description="セッションタイトル")
    language: Optional[str] = Field(
        None, max_length=50, description="プログラミング言語（例: 'python', 'javascript'）"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "user_id": "550e8400-e29b-41d4-a716-446655440000",
                "title": "ユーザー認証機能のレビュー",
                "language": "python",
            }
        }


class ChatSessionUpdate(BaseModel):
    """
    チャットセッション更新リクエストスキーマ。
    全てのフィールドはオプション（部分更新対応）。
    """

    title: Optional[str] = Field(
        None, min_length=1, max_length=200, description="セッションタイトル"
    )
    language: Optional[str] = Field(
        None, max_length=50, description="プログラミング言語"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "title": "更新されたセッションタイトル",
                "language": "typescript",
            }
        }


class ChatSessionResponse(BaseModel):
    """
    チャットセッション情報レスポンススキーマ。
    作成または更新されたセッション情報を返す。
    """

    id: UUID = Field(..., description="セッションID（UUID）")
    user_id: UUID = Field(..., description="ユーザーID（UUID）")
    title: str = Field(..., description="セッションタイトル")
    language: Optional[str] = Field(None, description="プログラミング言語")
    created_at: datetime = Field(..., description="作成日時（UTC）")
    updated_at: datetime = Field(..., description="更新日時（UTC）")

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": "650e8400-e29b-41d4-a716-446655440001",
                "user_id": "550e8400-e29b-41d4-a716-446655440000",
                "title": "ユーザー認証機能のレビュー",
                "language": "python",
                "created_at": "2025-10-15T02:00:00Z",
                "updated_at": "2025-10-15T02:00:00Z",
            }
        }
