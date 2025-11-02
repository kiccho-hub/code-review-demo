"""
OpenAI APIサービス
GPT-4oを使用したコードレビュー・チャット機能を提供
"""

import json
import logging
from collections.abc import AsyncGenerator

from openai import AsyncOpenAI, AuthenticationError, OpenAIError

from app.core.prompts import (
    SYSTEM_PROMPT,
    build_chat_prompt,
    build_review_prompt,
)

logger = logging.getLogger(__name__)


def build_prompt(
    mode: str,
    code: str,
    language: str,
    perspective: str | None = None,
    user_input: str | None = None,
) -> str:
    """
    モードと観点に基づいてプロンプトを生成。

    Args:
        mode: 生成モード（"review" または "chat"）
        code: レビュー対象のコード
        language: プログラミング言語
        perspective: レビュー観点（reviewモード時のみ必須）
        user_input: ユーザー入力（chatモード時のみ必須）

    Returns:
        生成されたプロンプト
    """
    if mode == "review":
        # reviewモードではperspectiveが必須
        if not perspective:
            raise ValueError("reviewモードではperspectiveが必須です")

        return build_review_prompt(code, language, perspective)

    else:  # chat mode
        # chatモードではuser_inputが必須
        if not user_input:
            raise ValueError("chatモードではuser_inputが必須です")

        return build_chat_prompt(code, language, user_input)


async def stream_openai_response(
    client: AsyncOpenAI, prompt: str
) -> AsyncGenerator[str, None]:
    """
    OpenAI APIからのストリーミングレスポンスを処理。

    Args:
        client: OpenAI APIクライアント
        prompt: 送信するプロンプト

    Yields:
        SSE形式のチャンク（"data: {content}\n\n"）
    """
    try:
        stream = await client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            stream=True,
            temperature=0.7,
            max_tokens=4096,
        )

        async for chunk in stream:
            if chunk.choices[0].delta.content:
                content = chunk.choices[0].delta.content
                # SSE形式で送信
                yield f"data: {json.dumps({'content': content})}\n\n"

        # ストリーム終了シグナル
        yield "data: [DONE]\n\n"

    except Exception as e:
        # エラーをSSE形式で送信
        error_message = f"OpenAI API error: {str(e)}"
        logger.error(error_message)
        yield f"data: {json.dumps({'error': error_message})}\n\n"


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
