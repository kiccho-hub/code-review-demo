"""
Message schemas for request/response validation.
"""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class MessageCreate(BaseModel):
    """
    メッセージ作成リクエストスキーマ。
    コードレビュー時のユーザー入力とAIレスポンスを保存する。
    """

    chat_session_id: UUID = Field(..., description="チャットセッションID（UUID）")
    role: str = Field(..., description="メッセージの役割（'user' または 'assistant'）")
    content: str = Field(
        ..., min_length=1, description="メッセージ内容（最大20,000文字）"
    )
    model_name: Optional[str] = Field(
        None, description="使用したLLMモデル（'TinySwallow-1.5B' または 'GPT-4o'）"
    )
    tokens_used: Optional[int] = Field(
        None, ge=0, description="使用したトークン数（GPT-4oの場合のみ記録）"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "chat_session_id": "650e8400-e29b-41d4-a716-446655440001",
                "role": "user",
                "content": "def calculate_sum(a, b):\n    return a + b",
                "model_name": "TinySwallow-1.5B",
                "tokens_used": None,
            }
        }


class MessageResponse(BaseModel):
    """
    メッセージ情報レスポンススキーマ。
    作成されたメッセージ情報を返す。
    """

    id: UUID = Field(..., description="メッセージID（UUID）")
    chat_session_id: UUID = Field(..., description="チャットセッションID（UUID）")
    role: str = Field(..., description="メッセージの役割")
    content: str = Field(..., description="メッセージ内容")
    model_name: Optional[str] = Field(None, description="使用したLLMモデル")
    tokens_used: Optional[int] = Field(None, description="使用したトークン数")
    created_at: datetime = Field(..., description="作成日時（UTC）")

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": "750e8400-e29b-41d4-a716-446655440002",
                "chat_session_id": "650e8400-e29b-41d4-a716-446655440001",
                "role": "assistant",
                "content": "このコードは基本的な加算関数です。問題ありません。",
                "model_name": "TinySwallow-1.5B",
                "tokens_used": None,
                "created_at": "2025-10-15T02:00:00Z",
            }
        }
