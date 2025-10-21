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
        if review_style == "review":
            system_message = """あなたは経験豊富な開発者です。以下のコードの概要をレビューしてください。

**レビュー観点**:
1. **目的**: このコードが何を実現しようとしているか
2. **処理内容**: どのような処理を行っているか（概要）
3. **ステップ**: 処理の流れを段階的に説明
4. **複雑な箇所**: 長い関数や複雑なロジックがあれば簡潔に解説
5. **改善提案**: より良い実装方法があれば提案

**注意**:
- 詳細なコード行ごとの解説は不要です
- 開発者向けの簡潔な概要を提供してください
- ユーザーは詳細が必要であれば追加で質問します

回答形式:
## 概要
[コードの目的と処理内容]

## 処理ステップ
1. [ステップ1]
2. [ステップ2]
...

## 改善提案
- [提案1]
- [提案2]
"""
        else:  # explain
            system_message = f"""あなたは優秀なプログラミング講師です。このコードを開発者だけでなく、プロダクトマネージャー（PM）も理解できるよう、**初心者にもわかりやすく詳細に解説**してください。

**解説内容**:
1. **コードの目的**: このコードが何をするものか、なぜ必要かを説明
2. **主要な処理**: ステップバイステップで詳細に説明
3. **使用している技術**: {language}の機能、構文、ライブラリの説明
4. **注意点**: 実行時の注意事項、前提条件、依存関係

**ペルソナ**:
- 技術に詳しくないPMにも理解できるよう、専門用語には補足説明を加えてください
- 初心者開発者が学習できるよう、コードの各部分の役割を詳しく説明してください

回答形式:
## コードの概要
[全体的な目的と背景]

## 詳細解説
### [セクション1タイトル]
[詳細な説明]

### [セクション2タイトル]
[詳細な説明]

## 技術的なポイント
- [ポイント1]
- [ポイント2]

## 注意点・前提条件
- [注意点1]
- [注意点2]
"""

        user_message = f"以下の{language}コードを{'レビュー' if review_style == 'review' else '解説'}してください：\n\n{code}"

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
