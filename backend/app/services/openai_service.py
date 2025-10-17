"""
OpenAI APIプロキシサービス。
バックエンド経由でOpenAI APIを呼び出し、ストリーミングレスポンスを提供する。
"""

import logging
from typing import AsyncGenerator

from openai import AsyncOpenAI, AuthenticationError, OpenAIError

logger = logging.getLogger(__name__)


class OpenAIService:
    """
    OpenAI APIプロキシサービス。

    ユーザーのAPIキーを使用してバックエンド経由でOpenAI APIを呼び出す。
    セキュリティのため、フロントエンドから直接APIを呼び出さない。
    """

    @staticmethod
    async def validate_api_key(api_key: str) -> tuple[bool, str | None]:
        """
        OpenAI APIキーを検証する。

        APIキー登録時にOpenAI APIへテストリクエストを送信して
        キーの有効性を確認します。

        Args:
            api_key: 検証するAPIキー（平文）

        Returns:
            tuple[is_valid, error_message]:
                - is_valid: APIキーが有効か
                - error_message: エラーメッセージ（無効な場合）
        """
        try:
            # OpenAIクライアント初期化
            client = AsyncOpenAI(api_key=api_key)

            # /v1/modelsエンドポイントで疎通確認
            await client.models.list()

            # ログにはユーザー識別子のみ記録（APIキーは記録しない）
            logger.info("API key validation successful")

            return True, None

        except AuthenticationError:
            logger.warning("API key validation failed: invalid credentials")
            return False, "APIキーが無効です。正しいキーを入力してください。"

        except OpenAIError as e:
            logger.error(f"OpenAI API error during validation: {type(e).__name__}")
            return (
                False,
                "OpenAI APIとの通信に失敗しました。しばらくしてから再試行してください。",
            )

        except Exception as e:
            logger.error(
                f"Unexpected error during API key validation: {type(e).__name__}"
            )
            return False, "予期しないエラーが発生しました。管理者に連絡してください。"

    def __init__(self, api_key: str):
        """
        OpenAIServiceを初期化する。

        Args:
            api_key: ユーザーのOpenAI APIキー（復号化済みの平文）
        """
        self.api_key = api_key
        self.client = AsyncOpenAI(api_key=api_key)

    async def create_review_stream(
        self, prompt: str, model: str = "gpt-4o"
    ) -> AsyncGenerator[str, None]:
        """
        OpenAI APIをストリーミングで呼び出す。

        Args:
            prompt: レビュー用プロンプト（システムプロンプトとユーザープロンプトを含む）
            model: 使用モデル（デフォルト: gpt-4o）

        Yields:
            レビュー結果のチャンク（テキスト）

        Raises:
            Exception: OpenAI API呼び出しエラー
        """
        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=[
                    {
                        "role": "user",
                        "content": prompt,
                    }
                ],
                max_tokens=4000,
                temperature=0.7,
                stream=True,
                timeout=30.0,
            )

            async for chunk in response:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content

        except Exception as e:
            logger.error(f"OpenAI API error: {str(e)}")
            raise
        finally:
            # セキュリティ: APIキーをメモリから削除
            self.api_key = None
            self.client = None
