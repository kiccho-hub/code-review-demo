"""OpenAI API検証サービス"""

import logging

from openai import AsyncOpenAI, AuthenticationError, OpenAIError

logger = logging.getLogger(__name__)


class OpenAIService:
    """OpenAI APIとの連携を管理するサービス"""

    @staticmethod
    async def validate_api_key(api_key: str) -> tuple[bool, str | None]:
        """
        OpenAI APIキーを検証する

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
