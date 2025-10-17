"""
コードレビューAPIのPydanticスキーマ定義。
リクエスト/レスポンスのデータモデルと入力バリデーションを提供する。
"""

import re
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator


class CodeReviewRequest(BaseModel):
    """
    コードレビューリクエストスキーマ。

    フィールド:
        code: レビュー対象コード（1〜20,000文字）
        model_name: 使用モデル（tinyswallow または gpt-4o）
        style: レビュースタイル（review または explain）
        language: プログラミング言語（オプション、未指定時は自動判定）
    """

    code: str = Field(
        ...,
        min_length=1,
        max_length=20000,
        description="レビュー対象コード（1〜20,000文字）",
    )
    model_name: Literal["tinyswallow", "gpt-4o"] = Field(
        default="tinyswallow", description="使用モデル（tinyswallow または gpt-4o）"
    )
    style: Literal["review", "explain"] = Field(
        default="review", description="レビュースタイル（review: レビューモード、explain: 解説モード）"
    )
    language: Optional[str] = Field(
        default=None,
        pattern="^(python|javascript|typescript|java|go|rust|cpp|c|ruby|php|swift|kotlin|csharp)$",
        description="プログラミング言語（オプション、未指定時は自動判定）",
    )

    @field_validator("code")
    @classmethod
    def sanitize_code(cls, v: str) -> str:
        """
        コード入力のサニタイズ（セキュリティ対策）。

        処理内容:
            - 制御文字（\x00〜\x1F、\x7F〜\x9F）を除去
            - NULL文字（\x00）を検出・除去（SQLインジェクション対策）
            - 空白のみの入力をブロック

        Args:
            v: 入力コード

        Returns:
            サニタイズ後のコード

        Raises:
            ValueError: 空白のみの入力、または極端に短いコード（10文字未満）の場合
        """
        # NULL文字の除去（SQLインジェクション対策）
        v = v.replace("\x00", "")

        # 制御文字を除去（\x00〜\x1F、\x7F〜\x9F）
        v = re.sub(r"[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]", "", v)

        # 空白のみの入力をブロック
        if not v.strip():
            raise ValueError("コードを入力してください")

        # 極端に短いコードの警告（10文字未満）
        if len(v.strip()) < 10:
            raise ValueError("コードが短すぎます。最低10文字以上のコードを入力してください")

        return v


class CodeReviewResponse(BaseModel):
    """
    コードレビューレスポンススキーマ。

    フィールド:
        review_text: レビュー結果のテキスト
        model_name: 使用したモデル名
        tokens_used: 使用トークン数（GPT-4oの場合のみ）
        language: 検出されたプログラミング言語
        session_id: 保存されたセッションID（ログインユーザーの場合のみ）
    """

    review_text: str
    model_name: str
    tokens_used: int = 0
    language: str
    session_id: Optional[str] = None
