"""
ChatSession schemas for request/response validation.
"""

from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.message import MessageResponse


class ChatSessionCreate(BaseModel):
    """
    チャットセッション作成リクエストスキーマ。
    /newページでコードレビュー実行時に送信される。
    """

    user_id: UUID = Field(..., description="ユーザーID（UUID）")
    title: str = Field(
        ..., min_length=1, max_length=200, description="セッションタイトル"
    )
    language: Optional[str] = Field(
        None,
        max_length=50,
        description="プログラミング言語（例: 'python', 'javascript'）",
    )
    model: Optional[str] = Field(
        None,
        max_length=50,
        description="使用モデル（例: 'tinyswallow', 'gpt-4o'）",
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
    model: Optional[str] = Field(
        None, max_length=50, description="使用モデル"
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
    model: Optional[str] = Field(None, description="使用モデル")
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


class ChatSessionResponseWithMessages(ChatSessionResponse):
    """
    チャットセッション情報レスポンススキーマ（メッセージ含む）。
    セッション詳細取得時に使用（/history/[id]ページ用）。
    """

    messages: List[MessageResponse] = Field(
        default_factory=list, description="セッションに属するメッセージ一覧"
    )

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
                "messages": [
                    {
                        "id": "750e8400-e29b-41d4-a716-446655440002",
                        "chat_session_id": "650e8400-e29b-41d4-a716-446655440001",
                        "role": "user",
                        "content": "def calculate_sum(a, b):\n    return a + b",
                        "model_name": None,
                        "tokens_used": None,
                        "created_at": "2025-10-15T02:00:00Z",
                    },
                    {
                        "id": "750e8400-e29b-41d4-a716-446655440003",
                        "chat_session_id": "650e8400-e29b-41d4-a716-446655440001",
                        "role": "assistant",
                        "content": "このコードは基本的な加算関数です。問題ありません。",
                        "model_name": "TinySwallow-1.5B",
                        "tokens_used": None,
                        "created_at": "2025-10-15T02:00:00Z",
                    },
                ],
            }
        }
