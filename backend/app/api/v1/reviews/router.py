"""
コードレビューAPIルーター。
SSEストリーミング、権限チェック、プロンプト生成を実装する。
"""

import json
import logging
from typing import AsyncGenerator, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user_optional
from app.api.v1.reviews.schemas import CodeReviewRequest
from app.core.database import get_db
from app.core.rate_limiter import limiter
from app.models.user import User
from app.services.openai_service import OpenAIService

router = APIRouter()
logger = logging.getLogger(__name__)


async def generate_sse_stream(
    service: OpenAIService, prompt: str
) -> AsyncGenerator[str, None]:
    """
    Server-Sent Events (SSE)形式でストリーミングを生成する。

    Args:
        service: OpenAIServiceインスタンス
        prompt: レビュー用プロンプト

    Yields:
        SSE形式のデータ（"data: {json}\n\n"）
    """
    try:
        async for chunk in service.create_review_stream(prompt):
            # SSE形式: data: {json}\n\n
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"
    except Exception as e:
        logger.error(f"Streaming error: {str(e)}")
        yield f"data: {json.dumps({'error': str(e)})}\n\n"
    finally:
        yield "data: [DONE]\n\n"


def build_prompt(code: str, style: str, language: str) -> str:
    """
    レビュースタイルに応じたプロンプトを生成する。

    Args:
        code: レビュー対象コード
        style: レビュースタイル（"review" または "explain"）
        language: プログラミング言語

    Returns:
        生成されたプロンプト

    Raises:
        ValueError: 不明なスタイルの場合
    """
    if style == "review":
        return f"""
以下の{language}コードをレビューしてください。
改善点、バグ、セキュリティ問題、パフォーマンス問題を指摘してください。

```{language}
{code}
```
"""
    elif style == "explain":
        return f"""
以下の{language}コードを解説してください。
初心者にも分かるように、処理の流れと各部分の役割を説明してください。

```{language}
{code}
```
"""
    else:
        raise ValueError(f"不明なスタイル: {style}")


@router.post("/stream")
@limiter.limit("10/minute")
async def create_code_review_stream(
    request: Request,
    review_request: CodeReviewRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    コードレビュー実行（ストリーミング）エンドポイント。

    権限:
        - ゲスト: TinySwallowのみ、1,000文字制限
        - ログイン: TinySwallow/GPT-4o、20,000文字制限

    Args:
        request: FastAPI Request オブジェクト
        review_request: コードレビューリクエスト
        db: 非同期データベースセッション
        current_user: 現在のログインユーザー（オプション）

    Returns:
        StreamingResponse: SSE形式のストリーミングレスポンス

    Raises:
        HTTPException: バリデーションエラー、権限エラー等
    """
    # 文字数制限チェック（ゲスト: 1,000文字、ログインユーザー: 20,000文字）
    max_length = 20000 if current_user else 1000
    if len(review_request.code) > max_length:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"コードは{max_length}文字以内で入力してください",
        )

    # モデル使用権限チェック
    if review_request.model_name == "gpt-4o":
        # GPT-4o: ログイン必須
        if not current_user:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="GPT-4oの使用にはログインが必要です",
            )

        # GPT-4o: APIキー登録必須
        if not current_user.openai_api_key_encrypted:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="GPT-4oの使用にはAPIキーの登録が必要です",
            )

        # OpenAI APIプロキシ経由でレビュー実行
        service = OpenAIService(api_key=current_user.openai_api_key_encrypted)
        prompt = build_prompt(
            code=review_request.code,
            style=review_request.style,
            language=review_request.language or "plaintext",
        )

        return StreamingResponse(
            generate_sse_stream(service, prompt), media_type="text/event-stream"
        )

    elif review_request.model_name == "tinyswallow":
        # TinySwallowはフロントエンドで処理
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="TinySwallowはフロントエンドで処理してください",
        )

    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"不明なモデル: {review_request.model_name}",
        )
