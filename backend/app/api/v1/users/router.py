"""
User API router for user management.
NextAuth.jsからの認証情報を受け取り、DBにユーザーを作成/更新する。
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse, UserUpdate

router = APIRouter()


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user_data: UserCreate, db: AsyncSession = Depends(get_db)
) -> UserResponse:
    """
    新規ユーザーを作成する。

    NextAuth.jsのGoogle OAuth認証後、初回ログイン時に呼び出される。
    既存ユーザーの場合は409 Conflictを返し、レスポンスボディに既存ユーザー情報を含める。

    Args:
        user_data: ユーザー作成リクエスト（email, name, image）
        db: データベースセッション

    Returns:
        作成されたユーザー情報

    Raises:
        HTTPException:
            - 409: ユーザーが既に存在する（レスポンスボディに既存ユーザー情報を含む）
            - 500: データベースエラー
    """
    try:
        # メールアドレスで既存ユーザーを検索
        result = await db.execute(select(User).where(User.email == user_data.email))
        existing_user = result.scalar_one_or_none()

        if existing_user:
            # 既存ユーザーの場合は409 Conflictを返す
            # レスポンスボディに既存ユーザー情報を含める（JSONResponse使用）
            return JSONResponse(
                status_code=status.HTTP_409_CONFLICT,
                content={
                    "id": str(existing_user.id),
                    "email": existing_user.email,
                    "name": existing_user.name,
                    "image": existing_user.image,
                    "openai_api_key_encrypted": existing_user.openai_api_key_encrypted,
                    "created_at": existing_user.created_at.isoformat(),
                    "updated_at": existing_user.updated_at.isoformat(),
                },
            )

        # 新規ユーザーを作成
        new_user = User(
            email=user_data.email, name=user_data.name, image=user_data.image
        )
        db.add(new_user)
        await db.commit()
        await db.refresh(new_user)
        return new_user

    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create user",
        ) from e


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> UserResponse:
    """
    ユーザー情報を更新する。

    Profileページから呼び出される。認証必須。
    自分自身のユーザー情報のみ更新可能。

    Args:
        user_id: 更新対象のユーザーID（UUID文字列）
        user_data: ユーザー更新リクエスト
        db: データベースセッション
        current_user: 認証済みユーザー

    Returns:
        更新されたユーザー情報

    Raises:
        HTTPException:
            - 403: 他のユーザーの情報を更新しようとした
            - 404: ユーザーが見つからない
            - 500: データベースエラー
    """
    try:
        # 権限チェック: 自分自身のユーザー情報のみ更新可能
        if str(current_user.id) != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only update your own user information",
            )

        # ユーザーを取得
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )

        # 部分更新: Noneでないフィールドのみ更新
        if user_data.name is not None:
            user.name = user_data.name
        if user_data.image is not None:
            user.image = user_data.image
        if user_data.openai_api_key_encrypted is not None:
            user.openai_api_key_encrypted = user_data.openai_api_key_encrypted

        await db.commit()
        await db.refresh(user)
        return user

    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update user",
        ) from e


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(user_id: str, db: AsyncSession = Depends(get_db)) -> UserResponse:
    """
    ユーザー情報を取得する。

    Args:
        user_id: ユーザーID（UUID文字列）
        db: データベースセッション

    Returns:
        ユーザー情報

    Raises:
        HTTPException: ユーザーが見つからない場合
    """
    try:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )

        return user

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve user",
        ) from e
