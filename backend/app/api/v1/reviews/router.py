"""
コードレビューAPIルーター。
SSEストリーミング、権限チェックを実装する。
"""

import logging

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from openai import AsyncOpenAI
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user_optional
from app.api.v1.reviews.schemas import CodeReviewRequest
from app.core.database import get_db
from app.core.rate_limiter import limiter
from app.models.user import User
from app.services.encryption_factory import EncryptionFactory
from app.services.openai_service import build_prompt, stream_openai_response

router = APIRouter()
logger = logging.getLogger(__name__)

# 環境に応じた暗号化サービスを取得
encryption_service = EncryptionFactory.get_encryption_service()


@router.post("/stream")
@limiter.limit("10/minute")
async def create_code_review_stream(
    request: Request,
    review_request: CodeReviewRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    """
    コードレビュー実行（ストリーミング）エンドポイント。

    Args:
        request: FastAPI Request オブジェクト
        review_request: コードレビューリクエスト（mode, perspective含む）
        db: 非同期データベースセッション
        current_user: 現在のログインユーザー（JWT認証済み）

    Returns:
        StreamingResponse: SSE形式のストリーミングレスポンス

    Raises:
        HTTPException: 認証エラー、APIキー未登録エラー等
    """
    # 1. ユーザー認証チェック（GPT-4oはログイン必須）
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="GPT-4oを使用するにはログインが必要です",
        )

    # 2. APIキー登録チェック
    if not current_user.openai_api_key_encrypted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OpenAI APIキーが登録されていません。設定ページでAPIキーを登録してください。",
        )

    # 3. APIキーの復号化（ローカル: 平文、本番: KMS復号化）
    try:
        # EncryptionFactoryで環境に応じた復号化を実行
        api_key = await encryption_service.decrypt(
            current_user.openai_api_key_encrypted
        )
        logger.info("APIキーの復号化に成功しました")
    except Exception as e:
        logger.error(f"APIキー復号化エラー: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="APIキーの復号化に失敗しました",
        ) from e

    # 4. OpenAI APIクライアント初期化
    client = AsyncOpenAI(api_key=api_key)

    # 5. プロンプト生成
    prompt = build_prompt(
        mode=review_request.mode,
        code=review_request.code,
        language=review_request.language,
        perspective=review_request.perspective,
        user_input=review_request.input,
    )

    # 6. ストリーミングレスポンス返却
    return StreamingResponse(
        stream_openai_response(client, prompt),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Nginxのバッファリング無効化
        },
    )
