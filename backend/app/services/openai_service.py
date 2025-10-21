"""
OpenAI APIサービス
"""
import logging
from typing import AsyncGenerator

from openai import AsyncOpenAI, AuthenticationError, OpenAIError

logger = logging.getLogger(__name__)

# システムプロンプト定数
SYSTEM_PROMPT_REVIEW = """あなたは優秀なコードレビュアーです。以下の観点でコードをレビューしてください：

1. **バグ・エラー検出**: 文法エラー、ロジックエラー、ランタイムエラー
2. **コード品質**: 可読性、命名規則、コメント
3. **ベストプラクティス**: 言語固有の推奨パターン、アンチパターン
4. **セキュリティ**: 脆弱性、機密情報のハードコーディング
5. **保守性**: コード複雑度、責務分離、リファクタリング提案"""

SYSTEM_PROMPT_EXPLAIN = """あなたは優秀なプログラミング講師です。以下のコードについて、初心者にもわかりやすく解説してください：

1. **目的**: このコードが何を実現しようとしているか
2. **処理内容**: どのような処理を行っているか（概要）
3. **ステップ**: 処理の流れを段階的に説明
4. **複雑な箇所**: 長い関数や複雑なロジックがあれば簡潔に解説"""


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

    def build_messages(
        self, code: str, language: str, review_style: str
    ) -> list[dict[str, str]]:
        """
        システムメッセージとユーザーメッセージを構築

        Args:
            code: レビュー対象のコード
            language: プログラミング言語
            review_style: 'review' または 'explain'

        Returns:
            メッセージのリスト
        """
        system_message = (
            SYSTEM_PROMPT_REVIEW if review_style == "review" else SYSTEM_PROMPT_EXPLAIN
        )

        user_message = (
            f"以下の{language}コードをレビューしてください：\n\n{code}"
            if review_style == "review"
            else f"以下の{language}コードを解説してください：\n\n{code}"
        )

        return [
            {"role": "system", "content": system_message},
            {"role": "user", "content": user_message},
        ]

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

    async def generate_streaming(
        self, code: str, language: str, review_style: str = "review"
    ) -> AsyncGenerator[str, None]:
        """
        ストリーミングでコードレビューを生成

        Args:
            code: レビュー対象のコード
            language: プログラミング言語
            review_style: 'review' または 'explain'

        Yields:
            生成されたテキストのチャンク
        """
        messages = self.build_messages(code, language, review_style)

        stream = await self.client.chat.completions.create(
            model="gpt-4o",
            messages=messages,  # type: ignore
            temperature=0.7,
            max_tokens=2048,
            stream=True,
        )

        async for chunk in stream:
            content = chunk.choices[0].delta.content
            if content:
                yield content
