"""
Review Session schemas for atomic operations
セッション + メッセージのアトミック操作用スキーマ
"""
from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, Field


class ModelName(str, Enum):
    """
    許可されるLLMモデル名（バックエンド形式のみ）
    フロントエンド形式（'TinySwallow-1.5B', 'GPT-4o'）は受け付けない
    """

    TINYSWALLOW = "tinyswallow"
    GPT4O = "gpt-4o"


class MessageData(BaseModel):
    """
    ユーザーメッセージデータ
    - content: ユーザーの質問のみ（例: "以下のJavaScriptコードをレビューしてください（観点: overall）"）
    - code: originalCode
    - language: プログラミング言語
    """

    content: str = Field(..., min_length=1, description="ユーザーの質問")
    code: str = Field(..., min_length=1, description="オリジナルコード")
    language: str | None = Field(None, description="プログラミング言語")


class AssistantMessageData(BaseModel):
    """
    アシスタントメッセージデータ
    - content: AIのMarkdownレスポンス
    - code: improvedCode（改善コードが生成されない場合は空文字列またはNone）
    - model_name: 使用したLLMモデル（必須、Enum型でバリデーション）
    - language: プログラミング言語
    """

    content: str = Field(..., min_length=1, description="AIのMarkdownレスポンス")
    code: str | None = Field(
        None, description="改善されたコード（生成されない場合はNone）"
    )
    model_name: ModelName = Field(
        ..., description="使用したLLMモデル（'tinyswallow' または 'gpt-4o' のみ）"
    )
    language: str | None = Field(None, description="プログラミング言語")


class CreateReviewSessionRequest(BaseModel):
    """
    初回レビューセッション作成リクエスト
    同一トランザクション内でSession + userメッセージ + assistantメッセージを作成

    title: ユーザーの質問の先頭50文字（フロントエンドで生成）
    """

    title: str = Field(
        ...,
        min_length=1,
        max_length=50,
        description="セッションタイトル（質問の先頭50文字）",
    )
    user_message: MessageData
    assistant_message: AssistantMessageData

    class Config:
        json_schema_extra = {
            "example": {
                "title": "以下のJavaScriptコードをレビューしてください（観点: overall）",
                "user_message": {
                    "content": "以下のJavaScriptコードをレビューしてください（観点: overall）",
                    "code": "const add = (a, b) => a + b;",
                    "language": "javascript",
                },
                "assistant_message": {
                    "content": "## 📋 分析概要\n...",
                    "code": "const add = (a: number, b: number): number => a + b;",
                    "model_name": "tinyswallow",
                    "language": "javascript",
                },
            }
        }


class AppendMessagesRequest(BaseModel):
    """
    既存セッションにメッセージ追加リクエスト
    同一トランザクション内でuserメッセージ + assistantメッセージを作成
    """

    user_message: MessageData
    assistant_message: AssistantMessageData


class ReviewSessionResponse(BaseModel):
    """
    レビューセッションレスポンス
    フロントエンドはこのIDを使ってmessages Stateを更新する
    """

    session_id: UUID
    user_message_id: UUID
    assistant_message_id: UUID
    created_at: datetime

    class Config:
        json_schema_extra = {
            "example": {
                "session_id": "650e8400-e29b-41d4-a716-446655440001",
                "user_message_id": "750e8400-e29b-41d4-a716-446655440002",
                "assistant_message_id": "750e8400-e29b-41d4-a716-446655440003",
                "created_at": "2025-10-29T10:00:00Z",
            }
        }
