"""APIキー管理のAPIルーター"""

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.api_key import (
    ApiKeyRegisterRequest,
    ApiKeyStatusResponse,
    ApiKeyUpdateRequest,
)
from app.services.encryption_factory import EncryptionFactory
from app.services.openai_service import OpenAIService

router = APIRouter(prefix="/api-keys", tags=["api-keys"])
logger = logging.getLogger(__name__)

# 環境に応じた暗号化サービスを取得
encryption_service = EncryptionFactory.get_encryption_service()


def mask_api_key(api_key: str) -> str:
    """
    APIキーをマスク表示する

    Args:
        api_key: 平文APIキー

    Returns:
        マスク済みAPIキー（例: "sk-...abc"）
    """
    if len(api_key) <= 3:
        return "sk-***"
    return f"sk-...{api_key[-3:]}"


@router.get("/status", response_model=ApiKeyStatusResponse)
async def get_api_key_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    現在のユーザーのAPIキー登録状態を取得

    Returns:
        ApiKeyStatusResponse: 登録状態とマスク済みキー
    """
    logger.info(
        f"[API KEY STATUS] Request from user_id={current_user.id}, email={current_user.email}"
    )

    # ユーザー情報を再取得（最新状態を確保）
    result = await db.execute(select(User).where(User.id == current_user.id))
    user = result.scalar_one_or_none()

    if not user:
        logger.error(f"[API KEY STATUS] User not found: user_id={current_user.id}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    # APIキーが登録されているか確認
    encrypted_key = user.openai_api_key_encrypted
    is_registered = bool(encrypted_key is not None and encrypted_key != "")

    logger.info(
        f"[API KEY STATUS] User {user.id}: "
        f"api_key_value={'EXISTS' if encrypted_key else 'NULL'}, "
        f"is_registered={is_registered}"
    )

    # 登録済みの場合は復号化してマスク表示
    masked_key = None
    if is_registered and encrypted_key is not None:
        try:
            decrypted_key = await encryption_service.decrypt(encrypted_key)
            masked_key = mask_api_key(decrypted_key)
        except Exception as e:
            logger.warning(
                f"[API KEY STATUS] Failed to decrypt API key for user {user.id}: {e}"
            )
            # 復号化失敗時（暗号化方式変更時など）はNoneを返す
            masked_key = None

    logger.info(
        f"[API KEY STATUS] Returning: is_registered={is_registered}, masked_key={masked_key}"
    )

    return ApiKeyStatusResponse(is_registered=is_registered, masked_key=masked_key)


@router.post("/register", response_model=ApiKeyStatusResponse)
async def register_api_key(
    request: ApiKeyRegisterRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    新規APIキーを登録

    本番環境: KMSで暗号化してDB保存
    ローカル環境: 平文でDB保存

    Args:
        request: APIキー登録リクエスト

    Returns:
        ApiKeyStatusResponse: 登録結果とマスク済みキー

    Raises:
        HTTPException: APIキーが無効、またはDBエラーの場合
    """
    logger.info(
        f"[API KEY REGISTER] Request from user_id={current_user.id}, email={current_user.email}"
    )
    logger.info(f"[API KEY REGISTER] API key format: {request.api_key[:10]}...")

    # 1. APIキーを検証
    is_valid, error_message = await OpenAIService.validate_api_key(request.api_key)

    if not is_valid:
        logger.warning(
            f"[API KEY REGISTER] Validation failed for user_id={current_user.id}: {error_message}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=error_message
        )

    logger.info(f"[API KEY REGISTER] Validation passed for user_id={current_user.id}")

    # 2. ユーザー情報を再取得
    result = await db.execute(select(User).where(User.id == current_user.id))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    # 3. 環境に応じて暗号化（本番: KMS、ローカル: 平文）
    encrypted_key = await encryption_service.encrypt(request.api_key)

    # 4. DB保存
    user.openai_api_key_encrypted = encrypted_key

    try:
        await db.commit()
        await db.refresh(user)
    except Exception as e:
        await db.rollback()
        logger.error(
            f"Database error during API key registration for user_id={user.id}: {type(e).__name__}"
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="APIキーの保存に失敗しました",
        ) from e

    # 5. マスク表示用に元のキーを使用
    masked_key = mask_api_key(request.api_key)

    # ログにはユーザーIDとマスク済みキーのみ記録
    logger.info(f"API key registered for user_id={user.id}, masked_key={masked_key}")

    return ApiKeyStatusResponse(is_registered=True, masked_key=masked_key)


@router.put("/update", response_model=ApiKeyStatusResponse)
async def update_api_key(
    request: ApiKeyUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    既存のAPIキーを更新

    本番環境: KMSで暗号化してDB保存
    ローカル環境: 平文でDB保存

    Args:
        request: APIキー更新リクエスト

    Returns:
        ApiKeyStatusResponse: 更新結果とマスク済みキー

    Raises:
        HTTPException: APIキーが無効、またはDBエラーの場合
    """
    # 1. APIキーを検証
    is_valid, error_message = await OpenAIService.validate_api_key(request.api_key)

    if not is_valid:
        logger.warning(
            f"API key update failed for user_id={current_user.id}: {error_message}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=error_message
        )

    # 2. ユーザー情報を再取得
    result = await db.execute(select(User).where(User.id == current_user.id))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    # 3. 環境に応じて暗号化（本番: KMS、ローカル: 平文）
    encrypted_key = await encryption_service.encrypt(request.api_key)

    # 4. DB更新
    user.openai_api_key_encrypted = encrypted_key

    try:
        await db.commit()
        await db.refresh(user)
    except Exception as e:
        await db.rollback()
        logger.error(
            f"Database error during API key update for user_id={user.id}: {type(e).__name__}"
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="APIキーの更新に失敗しました",
        ) from e

    # 5. マスク表示用に元のキーを使用
    masked_key = mask_api_key(request.api_key)

    # ログにはユーザーIDとマスク済みキーのみ記録
    logger.info(f"API key updated for user_id={user.id}, masked_key={masked_key}")

    return ApiKeyStatusResponse(is_registered=True, masked_key=masked_key)


@router.delete("/delete", response_model=ApiKeyStatusResponse)
async def delete_api_key(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    APIキーを削除

    Returns:
        ApiKeyStatusResponse: 削除結果（is_registered=False）

    Raises:
        HTTPException: DBエラーの場合
    """
    logger.info(f"[API KEY DELETE] Request from user_id={current_user.id}")

    # 1. ユーザー情報を再取得
    result = await db.execute(select(User).where(User.id == current_user.id))
    user = result.scalar_one_or_none()

    if not user:
        logger.error(f"[API KEY DELETE] User not found: user_id={current_user.id}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    # 2. APIキーを削除（NULLに設定）
    user.openai_api_key_encrypted = None

    try:
        await db.commit()
        await db.refresh(user)
    except Exception as e:
        await db.rollback()
        logger.error(
            f"[API KEY DELETE] Database error for user_id={user.id}: {type(e).__name__}"
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="APIキーの削除に失敗しました",
        ) from e

    logger.info(f"[API KEY DELETE] Successfully deleted for user_id={user.id}")

    # 3. JSONレスポンスを返す（プロキシでパース可能な形式）
    return ApiKeyStatusResponse(is_registered=False, masked_key=None)
