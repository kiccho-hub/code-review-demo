"""
User API router for user management.
NextAuth.jsからの認証情報を受け取り、DBにユーザーを作成/更新する。
"""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.chat_session import ChatSession
from app.models.message import Message
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse, UserUpdate
from app.services.encryption_factory import EncryptionFactory

router = APIRouter(prefix="/users", tags=["users"])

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


@router.post("", response_model=UserResponse)
async def create_user(
    user_data: UserCreate, db: AsyncSession = Depends(get_db)
) -> UserResponse:
    """
    新規ユーザーを作成する、または既存ユーザーを返す。

    NextAuth.jsのGoogle OAuth認証後に呼び出される。
    既存ユーザーの場合は200 OKで既存ユーザー情報を返す。
    新規ユーザーの場合は201 Createdで新規ユーザー情報を返す。

    Args:
        user_data: ユーザー作成リクエスト（email, name, image）
        db: データベースセッション

    Returns:
        ユーザー情報（新規または既存）

    Raises:
        HTTPException:
            - 500: データベースエラー
    """
    try:
        # メールアドレスで既存ユーザーを検索（ソフトデリート済みを除外）
        result = await db.execute(
            select(User).where(
                and_(User.email == user_data.email, User.deleted_at.is_(None))
            )
        )
        existing_user = result.scalar_one_or_none()

        if existing_user:
            # 既存ユーザーの場合は200 OKで既存ユーザー情報を返す
            # ログイン時は既存ユーザーの情報をそのまま返す
            return existing_user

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

        # ユーザーを取得（ソフトデリート済みを除外）
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.deleted_at.is_(None)))
        )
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

    APIキーが存在する場合は復号化してマスク表示する。

    Args:
        user_id: ユーザーID（UUID文字列）
        db: データベースセッション

    Returns:
        ユーザー情報（APIキーはマスク済み）

    Raises:
        HTTPException: ユーザーが見つからない場合
    """
    try:
        # ユーザーを取得（ソフトデリート済みを除外）
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.deleted_at.is_(None)))
        )
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )

        # APIキーが存在する場合は復号化してマスク表示
        masked_key = None
        if user.openai_api_key_encrypted:
            try:
                decrypted_key = await encryption_service.decrypt(
                    user.openai_api_key_encrypted
                )
                masked_key = mask_api_key(decrypted_key)
            except Exception:
                # 復号化失敗時（暗号化方式変更時等）はNoneを返す
                masked_key = None

        # UserResponseを返す際にマスク済みキーを設定
        return UserResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            image=user.image,
            openai_api_key_encrypted=masked_key,
            created_at=user.created_at,
            updated_at=user.updated_at,
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve user",
        ) from e


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    """
    ユーザーアカウントを削除する（ソフトデリート）。

    認証必須。自分自身のアカウントのみ削除可能。
    deleted_atに現在時刻を設定してソフトデリート。
    関連するchat_sessionsとmessagesもカスケードでソフトデリートされる。

    Args:
        user_id: 削除対象のユーザーID（UUID文字列）
        db: データベースセッション
        current_user: 認証済みユーザー

    Raises:
        HTTPException:
            - 403: 他のユーザーのアカウントを削除しようとした
            - 404: ユーザーが見つからない
            - 500: データベースエラー
    """
    print(f"[DELETE USER] Received request to delete user: {user_id}")
    print(f"[DELETE USER] Current user: {current_user.id}")

    try:
        # 権限チェック: 自分自身のアカウントのみ削除可能
        if str(current_user.id) != user_id:
            print(
                f"[DELETE USER] Permission denied: current_user.id={current_user.id}, requested_user_id={user_id}"
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete your own account",
            )

        # ユーザーを取得（削除されていないもののみ）
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.deleted_at.is_(None)))
        )
        user = result.scalar_one_or_none()

        if not user:
            print(f"[DELETE USER] User not found: {user_id}")
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )

        # ソフトデリート時刻
        now = datetime.now(UTC)

        # ユーザーをソフトデリート
        user.deleted_at = now  # type: ignore
        print(f"[DELETE USER] Soft-deleting user: {user_id}")

        # 紐づくchat_sessionsを取得してソフトデリート
        sessions_result = await db.execute(
            select(ChatSession).where(
                and_(ChatSession.user_id == user_id, ChatSession.deleted_at.is_(None))
            )
        )
        sessions = sessions_result.scalars().all()

        # 各セッションをソフトデリート
        for session in sessions:
            session.deleted_at = now  # type: ignore
            print(f"[DELETE USER] Soft-deleting session: {session.id}")

            # 紐づくメッセージを取得してソフトデリート
            messages_result = await db.execute(
                select(Message).where(
                    and_(
                        Message.chat_session_id == session.id,
                        Message.deleted_at.is_(None),
                    )
                )
            )
            messages = messages_result.scalars().all()

            # 各メッセージをソフトデリート
            for message in messages:
                message.deleted_at = now  # type: ignore
                print(f"[DELETE USER] Soft-deleting message: {message.id}")

        await db.commit()
        print(f"[DELETE USER] Successfully deleted user: {user_id}")

    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        print(f"[DELETE USER] Error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete user",
        ) from e
