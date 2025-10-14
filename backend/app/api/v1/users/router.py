"""
User API router for user management.
NextAuth.jsからの認証情報を受け取り、DBにユーザーを作成/更新する。
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse

router = APIRouter()


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_or_update_user(
    user_data: UserCreate, db: AsyncSession = Depends(get_db)
) -> UserResponse:
    """
    ユーザーを作成または更新する（upsert）。

    NextAuth.jsのGoogle OAuth認証後に呼び出される。
    既存ユーザーの場合は情報を更新し、新規の場合は作成する。

    Args:
        user_data: ユーザー作成リクエスト（email, name, image）
        db: データベースセッション

    Returns:
        作成または更新されたユーザー情報

    Raises:
        HTTPException: データベースエラー時
    """
    try:
        # メールアドレスで既存ユーザーを検索
        result = await db.execute(select(User).where(User.email == user_data.email))
        existing_user = result.scalar_one_or_none()

        if existing_user:
            # 既存ユーザーの場合は情報を更新
            existing_user.name = user_data.name
            existing_user.image = user_data.image
            await db.commit()
            await db.refresh(existing_user)
            return existing_user
        else:
            # 新規ユーザーの場合は作成
            new_user = User(
                email=user_data.email, name=user_data.name, image=user_data.image
            )
            db.add(new_user)
            await db.commit()
            await db.refresh(new_user)
            return new_user

    except IntegrityError as e:
        # データベース整合性エラー（重複キーなど）
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="User already exists or database constraint violation",
        ) from e
    except Exception as e:
        # その他のデータベースエラー
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create or update user",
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
