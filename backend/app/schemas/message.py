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
        ...,
        min_length=1,
        description="メッセージ内容（user: 質問 / assistant: Markdownレスポンス）",
    )
    code: Optional[str] = Field(
        None, description="コード内容（user: originalCode / assistant: improvedCode）"
    )
    language: Optional[str] = Field(
        None, max_length=50, description="プログラミング言語"
    )
    review_perspective: Optional[str] = Field(
        None, max_length=100, description="レビュー観点（Phase 13で実装）"
    )
    model_name: Optional[str] = Field(
        None, description="使用したLLMモデル（'TinySwallow-1.5B' または 'GPT-4o'）"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "chat_session_id": "650e8400-e29b-41d4-a716-446655440001",
                "role": "user",
                "content": "以下のコードをレビューしてください",
                "code": "def calculate_sum(a, b):\n    return a + b",
                "language": "python",
                "review_perspective": None,
                "model_name": None,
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
    code: Optional[str] = Field(None, description="コード内容")
    language: Optional[str] = Field(None, description="プログラミング言語")
    review_perspective: Optional[str] = Field(None, description="レビュー観点")
    model_name: Optional[str] = Field(None, description="使用したLLMモデル")
    created_at: datetime = Field(..., description="作成日時（UTC）")
    updated_at: datetime = Field(..., description="更新日時（UTC）")
    deleted_at: Optional[datetime] = Field(
        None, description="削除日時（ソフトデリート、NULL=未削除）"
    )

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": "750e8400-e29b-41d4-a716-446655440002",
                "chat_session_id": "650e8400-e29b-41d4-a716-446655440001",
                "role": "assistant",
                "content": "このコードは基本的な加算関数です。問題ありません。",
                "code": "def calculate_sum(a: int, b: int) -> int:\n    return a + b",
                "language": "python",
                "review_perspective": None,
                "model_name": "TinySwallow-1.5B",
                "created_at": "2025-10-15T02:00:00Z",
                "updated_at": "2025-10-15T02:00:00Z",
                "deleted_at": None,
            }
        }
