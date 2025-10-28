"""
コードレビューAPIのPydanticスキーマ定義。
リクエスト/レスポンスのデータモデルと入力バリデーションを提供する。
"""

import re
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator


class CodeReviewRequest(BaseModel):
    """
    コードレビューリクエストスキーマ。

    フィールド:
        code: レビュー対象コード（1〜20,000文字）
        language: プログラミング言語
        mode: 生成モード（review または chat）
        perspective: レビュー観点（reviewモード時のみ必須）
        input: ユーザー入力（chatモード時のみ必須）
    """

    code: str = Field(
        ...,
        min_length=1,
        max_length=20000,
        description="レビュー対象コード（1〜20,000文字）",
    )
    language: str = Field(
        ...,
        description="プログラミング言語",
    )
    mode: Literal["review", "chat"] = Field(
        ...,
        description="生成モード（review: レビュー実行、chat: 質問応答）",
    )
    perspective: Optional[
        Literal["overall", "security", "performance", "maintainability", "readability"]
    ] = Field(
        None,
        description="レビュー観点（reviewモード時のみ必須）",
    )
    input: Optional[str] = Field(
        None,
        min_length=1,
        max_length=1000,
        description="チャットモードでのユーザー入力（chatモード時のみ必須）",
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
            ValueError: 空白のみの入力の場合
        """
        # NULL文字の除去（SQLインジェクション対策）
        v = v.replace("\x00", "")

        # 制御文字を除去（\x00〜\x1F、\x7F〜\x9F）
        v = re.sub(r"[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]", "", v)

        # 空白のみの入力をブロック
        if not v.strip():
            raise ValueError("コードを入力してください")

        return v

    @field_validator("input")
    @classmethod
    def sanitize_input(cls, v: Optional[str]) -> Optional[str]:
        """
        ユーザー入力のサニタイズ（セキュリティ対策）。

        処理内容:
            - 制御文字（\x00〜\x1F、\x7F〜\x9F）を除去
            - NULL文字（\x00）を検出・除去
            - 空白のみの入力をエラー

        Args:
            v: ユーザー入力

        Returns:
            サニタイズ後の入力、またはNone

        Raises:
            ValueError: 空白のみの入力の場合
        """
        if v is None:
            return None

        # NULL文字の除去
        v = v.replace("\x00", "")

        # 制御文字を除去
        v = re.sub(r"[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]", "", v)

        # 空白のみの入力をブロック
        if not v.strip():
            raise ValueError("入力が空です。質問を入力してください")

        return v

    @model_validator(mode="after")
    def validate_mode_requirements(self):
        """
        モードに応じた必須フィールドのバリデーション。

        - reviewモード: perspectiveが必須、inputは不要
        - chatモード: inputが必須、perspectiveは不要
        """
        if self.mode == "review":
            if not self.perspective:
                raise ValueError("reviewモードではperspectiveが必須です")
            # reviewモードではinputは不要（あっても無視）
            self.input = None
        elif self.mode == "chat":
            if not self.input:
                raise ValueError("chatモードではinputが必須です")
            # chatモードではperspectiveは不要（あっても無視）
            self.perspective = None
        return self


class CodeReviewResponse(BaseModel):
    """
    コードレビューレスポンススキーマ（非ストリーミング用）。

    フィールド:
        review: レビュー結果
        improved_code: 改善後のコード（オプション）
    """

    review: str = Field(..., description="レビュー結果")
    improved_code: Optional[str] = Field(None, description="改善後のコード")
