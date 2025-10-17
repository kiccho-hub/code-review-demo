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

    code: str = Field(..., min_length=1, max_length=20000)
    model_name: Literal["tinyswallow", "gpt-4o"] = Field(default="tinyswallow")
    style: Literal["review", "explain"] = Field(default="review")
    language: Optional[str] = Field(
        default=None,
        pattern="^(python|javascript|typescript|java|go|rust|cpp|c|ruby|php)$",
    )

    @field_validator("code")
    @classmethod
    def sanitize_code(cls, v: str) -> str:
        """
        コード入力のサニタイズ。

        処理内容:
            - 制御文字（\x00〜\x1F、\x7F）を除去
            - 空白のみの入力をブロック

        Args:
            v: 入力コード

        Returns:
            サニタイズ後のコード

        Raises:
            ValueError: 空白のみの入力の場合
        """
        # 制御文字を除去
        v = re.sub(r"[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]", "", v)

        # 空白のみの入力をブロック
        if not v.strip():
            raise ValueError("コードを入力してください")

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
