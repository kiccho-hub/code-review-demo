"""
ChatSession API router for managing code review sessions.
認証済みユーザーのセッション管理、履歴取得、フィルタリングを提供する。
"""

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user, get_db
from app.models.chat_session import ChatSession
from app.models.message import Message
from app.models.user import User
from app.schemas.chat_session import (
    ChatSessionCreate,
    ChatSessionResponse,
    ChatSessionResponseWithMessages,
    ChatSessionUpdate,
)

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.get("/", response_model=List[ChatSessionResponse])
async def get_sessions(
    user_id: Optional[str] = Query(
        None, description="ユーザーID（UUID文字列）でフィルタリング"
    ),
    language: Optional[str] = Query(None, description="プログラミング言語でフィルタリング"),
    search: Optional[str] = Query(None, description="タイトル検索キーワード"),
    limit: int = Query(20, ge=1, le=100, description="取得件数（デフォルト: 20）"),
    offset: int = Query(0, ge=0, description="オフセット（デフォルト: 0）"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[ChatSessionResponse]:
    """
    ユーザーのチャットセッション一覧を取得する。

    認証必須。自分自身のセッションのみ取得可能。
    ページネーション、フィルタリング、検索に対応。

    Args:
        user_id: フィルタリング用ユーザーID（現在のユーザーと一致する必要がある）
        language: プログラミング言語フィルタ
        search: タイトル検索キーワード
        limit: 取得件数（最大100件）
        offset: オフセット
        db: データベースセッション
        current_user: 認証済みユーザー

    Returns:
        チャットセッション一覧（作成日時降順）

    Raises:
        HTTPException:
            - 403: 他のユーザーのセッションを取得しようとした
            - 500: データベースエラー
    """
    try:
        # user_idパラメータが指定されている場合、現在のユーザーと一致する必要がある
        if user_id and str(current_user.id) != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access your own sessions",
            )

        # クエリ構築
        query = select(ChatSession).where(
            and_(
                ChatSession.user_id == current_user.id,
                ChatSession.deleted_at.is_(None),
            )
        )

        # フィルタリング
        if language:
            query = query.where(ChatSession.language == language)

        if search:
            # タイトル部分一致検索（大文字小文字を区別しない）
            query = query.where(ChatSession.title.ilike(f"%{search}%"))

        # ソート（作成日時降順）とページネーション
        query = query.order_by(desc(ChatSession.created_at)).limit(limit).offset(offset)

        # 実行
        result = await db.execute(query)
        sessions = result.scalars().all()

        return sessions

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve sessions",
        ) from e


@router.get("/{session_id}", response_model=ChatSessionResponseWithMessages)
async def get_session(
    session_id: str,
    include_messages: bool = Query(
        True, description="メッセージを含めるかどうか（デフォルト: True）"
    ),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatSessionResponseWithMessages:
    """
    特定のチャットセッション情報を取得する。

    認証必須。自分自身のセッションのみ取得可能。
    デフォルトでメッセージも含めて返す（/history/[id]ページ用）。

    Args:
        session_id: セッションID（UUID文字列）
        include_messages: メッセージを含めるか（デフォルト: True）
        db: データベースセッション
        current_user: 認証済みユーザー

    Returns:
        チャットセッション情報（メッセージ含む）

    Raises:
        HTTPException:
            - 403: 他のユーザーのセッションを取得しようとした
            - 404: セッションが見つからない
            - 500: データベースエラー
    """
    try:
        # セッションを取得（メッセージも含める）
        query = select(ChatSession).where(
            and_(ChatSession.id == session_id, ChatSession.deleted_at.is_(None))
        )

        # メッセージを含める場合、selectinloadで一緒に取得
        if include_messages:
            query = query.options(selectinload(ChatSession.messages))

        result = await db.execute(query)
        session = result.scalar_one_or_none()

        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
            )

        # 権限チェック: 自分自身のセッションのみアクセス可能
        if session.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access your own sessions",
            )

        return session

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve session",
        ) from e


@router.post("/", response_model=ChatSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    session_data: ChatSessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatSessionResponse:
    """
    新規チャットセッションを作成する。

    認証必須。自分自身のセッションのみ作成可能。

    Args:
        session_data: セッション作成リクエスト
        db: データベースセッション
        current_user: 認証済みユーザー

    Returns:
        作成されたセッション情報

    Raises:
        HTTPException:
            - 403: 他のユーザーのセッションを作成しようとした
            - 500: データベースエラー
    """
    try:
        # 権限チェック: 自分自身のセッションのみ作成可能
        if session_data.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only create your own sessions",
            )

        # 新規セッションを作成
        new_session = ChatSession(
            user_id=session_data.user_id,
            title=session_data.title,
            language=session_data.language,
        )
        db.add(new_session)
        await db.commit()
        await db.refresh(new_session)
        return new_session

    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create session",
        ) from e


@router.put("/{session_id}", response_model=ChatSessionResponse)
async def update_session(
    session_id: str,
    session_data: ChatSessionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatSessionResponse:
    """
    チャットセッション情報を更新する。

    認証必須。自分自身のセッションのみ更新可能。

    Args:
        session_id: 更新対象のセッションID（UUID文字列）
        session_data: セッション更新リクエスト
        db: データベースセッション
        current_user: 認証済みユーザー

    Returns:
        更新されたセッション情報

    Raises:
        HTTPException:
            - 403: 他のユーザーのセッションを更新しようとした
            - 404: セッションが見つからない
            - 500: データベースエラー
    """
    try:
        # セッションを取得
        result = await db.execute(
            select(ChatSession).where(
                and_(
                    ChatSession.id == session_id, ChatSession.deleted_at.is_(None)
                )
            )
        )
        session = result.scalar_one_or_none()

        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
            )

        # 権限チェック: 自分自身のセッションのみ更新可能
        if session.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only update your own sessions",
            )

        # 部分更新: Noneでないフィールドのみ更新
        if session_data.title is not None:
            session.title = session_data.title
        if session_data.language is not None:
            session.language = session_data.language

        await db.commit()
        await db.refresh(session)
        return session

    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update session",
        ) from e


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(
    session_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    """
    チャットセッションを削除する（ソフトデリート）。

    認証必須。自分自身のセッションのみ削除可能。
    deleted_atに現在時刻を設定してソフトデリート。
    関連するメッセージもCASCADE削除される。

    Args:
        session_id: 削除対象のセッションID（UUID文字列）
        db: データベースセッション
        current_user: 認証済みユーザー

    Raises:
        HTTPException:
            - 403: 他のユーザーのセッションを削除しようとした
            - 404: セッションが見つからない
            - 500: データベースエラー
    """
    try:
        # セッションを取得
        result = await db.execute(
            select(ChatSession).where(
                and_(
                    ChatSession.id == session_id, ChatSession.deleted_at.is_(None)
                )
            )
        )
        session = result.scalar_one_or_none()

        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
            )

        # 権限チェック: 自分自身のセッションのみ削除可能
        if session.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete your own sessions",
            )

        # ソフトデリート
        session.deleted_at = datetime.utcnow()
        await db.commit()

    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete session",
        ) from e
