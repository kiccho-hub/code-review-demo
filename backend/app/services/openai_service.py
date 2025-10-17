"""
OpenAI APIプロキシサービス。
バックエンド経由でOpenAI APIを呼び出し、ストリーミングレスポンスを提供する。
"""

import logging
from typing import AsyncGenerator

from openai import AsyncOpenAI

logger = logging.getLogger(__name__)


class OpenAIService:
    """
    OpenAI APIプロキシサービス。

    ユーザーのAPIキーを使用してバックエンド経由でOpenAI APIを呼び出す。
    セキュリティのため、フロントエンドから直接APIを呼び出さない。
    """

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
