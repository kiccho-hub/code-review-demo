"""
OpenAI APIサービス
GPT-4oを使用したコードレビュー・チャット機能を提供
"""

import json
import logging
from typing import AsyncGenerator, Dict, Optional

from openai import AsyncOpenAI, AuthenticationError, OpenAIError

logger = logging.getLogger(__name__)

# レビュー観点別プロンプト定義（reviewモード用のみ）
REVIEW_PROMPTS: Dict[str, str] = {
    "overall": "以下のコードを総合的にレビューしてください。セキュリティ、パフォーマンス、保守性、可読性のすべての観点から問題点と改善提案を行ってください。",
    "security": "以下のコードをセキュリティの観点からレビューしてください。特に、SQLインジェクション、XSS、認証・認可、暗号化、機密情報の扱いに注目してください。",
    "performance": "以下のコードをパフォーマンスの観点からレビューしてください。計算量、メモリ使用量、不要な処理、キャッシュの活用可能性を分析してください。",
    "maintainability": "以下のコードを保守性の観点からレビューしてください。SOLID原則、責務分離、テスタビリティ、拡張性について評価してください。",
    "readability": "以下のコードを可読性の観点からレビューしてください。変数名・関数名の適切さ、コメントの質、コード構造の明確さを評価してください。",
}


def build_prompt(
    mode: str,
    code: str,
    language: str,
    perspective: Optional[str] = None,
    user_input: Optional[str] = None,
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

        instruction = REVIEW_PROMPTS[perspective]

        return f"""{instruction}

【Original Code】
```{language}
{code}
```

【出力形式】
以下の形式で出力してください:

### CONTENT_START ###
## 📋 分析概要
（コード全体の簡潔な評価を1-2文で記載）

## ❌ 問題点
- （問題点を箇条書きで列挙）

## ✅ 改善提案
- （具体的な改善方法を箇条書きで提案）

## 🌟 良い点
- （コードの優れている点を箇条書きで記載）
### CONTENT_END ###

### CODE_START ###

（Original Codeの改善後のコード全文をここに記載。必ずコードを省略しないこと。）

### CODE_END ###"""

    else:  # chat mode
        # chatモードではuser_inputが必須
        if not user_input:
            raise ValueError("chatモードではuser_inputが必須です")

        return f"""以下のコードについて、ユーザーからの質問に回答してください。

【ユーザーからの質問】
{user_input}

【Original Code】
```{language}
{code}
```

【回答ガイドライン】
1. 質問の指示（「5行で」「初心者向けに」等）を必ず守ること
2. 「解説」「説明」を求めている → 説明のみを記載
3. 「改善」「修正」を求めている → 説明 + 改善後のコード全文を記載

【出力形式】
### CONTENT_START ###
（質問に対する回答）
### CONTENT_END ###

### CODE_START ###
（改善コードがある場合のみ記載。コードブロック記号は使用しない）
### CODE_END ###"""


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
                {"role": "system", "content": "あなたは優秀なコードレビュアーです。"},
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
