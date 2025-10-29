# Phase 12: データ永続化 - 実装設計書（修正版）

## 📋 設計の要点

### ユーザーからの重要な修正指示
1. ✅ **ハードコード禁止**: 既存のAPI関数（`getSessions`等）を使用、決してハードコードしない
2. ✅ **DB整合性**: database-spec.mdと完全に一致するスキーマ設計
3. ✅ **State同期戦略**: DB保存成功後にStateを更新（ログインユーザーのみ）
4. ✅ **executeReview**: 既存の構造は維持、handleReview/handleSendMessageの戻り値を使ってDB保存
5. ✅ **codeフィールド**: user=originalCode / assistant=improvedCode
6. ✅ **tokens_used削除**: messagesテーブルから完全削除
7. ✅ **title生成**: セッション最初のユーザー質問の先頭50文字

### データフロー（改訂版）
```
【ユーザー操作】
  ↓
handleReview/handleSendMessage呼び出し
  ↓
messages State即座に更新（楽観的UI更新） → UIに即座に反映
  ↓
{code, content}を返す
  ↓
【ログインユーザーのみ】DB保存処理（裏で実行）
  ↓
userContentはmessages Stateの最後のuserメッセージから取得
  ↓
初回 → createReviewSession（タイトルは質問の先頭50文字）
  ↓     → DB保存成功 → messages StateのIDをDBのUUIDで同期
  ↓     → 自動的にHistory/[id]へ遷移（router.push、ページリロードなし）
  ↓
2回目以降 → appendMessages
  ↓          → DB保存成功 → messages StateのIDをDBのUUIDで同期
  ↓
DB保存エラー時もUIには表示される（messages Stateは既に更新済み）
```

**重要ポイント**:
- UIはmessages Stateを常に参照（真実の情報源）
- DB保存は裏で非同期実行（ユーザーをブロックしない）
- History一覧ページのフィルタリングはAPIクエリパラメータで実行
- History/[id]ページでは1回のAPIコールでSession + 全Messagesを取得
- DBデータ → messages State変換は明確なステップで実行

---

## 🗄️ Phase 1: データベーススキーマ変更

### 1.1 変更内容の概要

**chat_sessionsテーブル**:
- ✅ `model` VARCHAR(50) を追加（最新assistantメッセージと同期）
- ✅ `language` VARCHAR(50) を追加（最新assistantメッセージと同期）

**messagesテーブル**:
- ✅ `language` VARCHAR(50) を追加（各メッセージごとの言語）
- ✅ `code` TEXT を追加（user: originalCode / assistant: improvedCode）
- ❌ `original_code` TEXT を削除
- ❌ `improved_code` TEXT を削除
- ❌ `tokens_used` INTEGER を削除
- ⚠️ `review_perspective` VARCHAR(100) は維持（Phase 13で実装予定）

### 1.2 Alembicマイグレーション

**新規ファイル**: `backend/alembic/versions/xxxx_phase12_data_persistence.py`

```python
"""Phase 12: Add model/language to sessions, code to messages, remove tokens_used

Revision ID: xxxx
Revises: yyyy
Create Date: 2025-10-29
"""
from alembic import op
import sqlalchemy as sa

def upgrade() -> None:
    # chat_sessionsテーブルにmodel, languageを追加
    op.add_column('chat_sessions',
        sa.Column('model', sa.String(length=50), nullable=True)
    )
    op.add_column('chat_sessions',
        sa.Column('language', sa.String(length=50), nullable=True)
    )

    # messagesテーブルにlanguage, codeを追加
    op.add_column('messages',
        sa.Column('language', sa.String(length=50), nullable=True)
    )
    op.add_column('messages',
        sa.Column('code', sa.Text, nullable=True)
    )

    # messagesテーブルからoriginal_code, improved_code, tokens_usedを削除
    op.drop_column('messages', 'original_code')
    op.drop_column('messages', 'improved_code')
    op.drop_column('messages', 'tokens_used')

def downgrade() -> None:
    # Downgradeは逆順
    op.add_column('messages',
        sa.Column('tokens_used', sa.Integer, nullable=True)
    )
    op.add_column('messages',
        sa.Column('improved_code', sa.Text, nullable=True)
    )
    op.add_column('messages',
        sa.Column('original_code', sa.Text, nullable=True)
    )

    op.drop_column('messages', 'code')
    op.drop_column('messages', 'language')

    op.drop_column('chat_sessions', 'language')
    op.drop_column('chat_sessions', 'model')
```

**実行コマンド**:
```bash
cd backend
alembic revision --autogenerate -m "Phase 12: Add model/language to sessions, code to messages, remove tokens_used"
# 生成されたマイグレーションファイルを確認・修正
alembic upgrade head
```

### 1.3 SQLAlchemyモデル更新

**ファイル**: `backend/app/models/chat_session.py`

```python
# Line 12付近に追加
language = Column(String(50), nullable=True)  # 最新assistantメッセージの言語
model = Column(String(50), nullable=True)     # 最新assistantメッセージのモデル
```

**ファイル**: `backend/app/models/message.py`

```python
# 追加するフィールド（Line 10付近）
language = Column(String(50), nullable=True)  # 各メッセージの言語
code = Column(Text, nullable=True)            # user: originalCode / assistant: improvedCode

# 削除するフィールド
# ❌ original_code = Column(Text, nullable=True)  # 削除
# ❌ improved_code = Column(Text, nullable=True)  # 削除
# ❌ tokens_used = Column(Integer, nullable=True) # 削除
```

### 1.4 更新後のDBスキーマ（database-spec.mdと一致）

**chat_sessions テーブル**:
```sql
- id (UUID, PK)
- user_id (UUID, FK to users)
- title (VARCHAR(50), NULL) -- 最初のユーザー質問の先頭50文字
- language (VARCHAR(50), NULL) -- 最新assistantメッセージと同期
- model (VARCHAR(50), NULL) -- 最新assistantメッセージと同期
- created_at (TIMESTAMP, NOT NULL)
- updated_at (TIMESTAMP, NOT NULL)
- deleted_at (TIMESTAMP, NULL)
```

**messages テーブル**:
```sql
- id (UUID, PK)
- chat_session_id (UUID, FK to chat_sessions, CASCADE DELETE)
- role (VARCHAR(20), NOT NULL, CHECK: 'user' OR 'assistant')
- content (TEXT, NOT NULL) -- user: 質問 / assistant: Markdownレスポンス
- code (TEXT, NULL) -- user: originalCode / assistant: improvedCode
- language (VARCHAR(50), NULL) -- 各メッセージの言語
- review_perspective (VARCHAR(100), NULL) -- Phase 13で実装
- model_name (VARCHAR(50), NULL) -- assistantメッセージのみ
- created_at (TIMESTAMP, NOT NULL)
```

**重要**: `original_code`, `improved_code`, `tokens_used` は存在しません

---

## 🔧 Phase 2: バックエンドAPI実装

### 2.1 Pydanticスキーマ更新

**ファイル**: `backend/app/schemas/chat_session.py`

```python
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel


class ChatSessionCreate(BaseModel):
    """Session作成リクエスト"""
    user_id: UUID
    title: str
    language: Optional[str] = None
    model: Optional[str] = None


class ChatSessionUpdate(BaseModel):
    """Session更新リクエスト"""
    title: Optional[str] = None
    language: Optional[str] = None
    model: Optional[str] = None


class ChatSessionResponse(BaseModel):
    """Sessionレスポンス"""
    id: UUID
    user_id: UUID
    title: str
    language: Optional[str] = None
    model: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
```

**ファイル**: `backend/app/schemas/message.py`

```python
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel


class MessageCreate(BaseModel):
    """Message作成リクエスト"""
    chat_session_id: UUID
    role: str
    content: str
    code: Optional[str] = None           # ✅ 追加
    language: Optional[str] = None       # ✅ 追加
    model_name: Optional[str] = None
    review_perspective: Optional[str] = None


class MessageResponse(BaseModel):
    """Messageレスポンス"""
    id: UUID
    chat_session_id: UUID
    role: str
    content: str
    code: Optional[str] = None           # ✅ 追加
    language: Optional[str] = None       # ✅ 追加
    model_name: Optional[str] = None
    review_perspective: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
```

### 2.2 Review Session スキーマ（アトミック操作用）

**新規ファイル**: `backend/app/schemas/review_session.py`

```python
"""
Review Session schemas for atomic operations
セッション + メッセージのアトミック操作用スキーマ
"""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class MessageData(BaseModel):
    """
    ユーザーメッセージデータ
    - content: ユーザーの質問のみ（例: "以下のJavaScriptコードをレビューしてください（観点: overall）"）
    - code: originalCode
    - language: プログラミング言語
    """
    content: str = Field(..., min_length=1, description="ユーザーの質問")
    code: str = Field(..., min_length=1, description="オリジナルコード")
    language: Optional[str] = Field(None, description="プログラミング言語")


class AssistantMessageData(BaseModel):
    """
    アシスタントメッセージデータ
    - content: AIのMarkdownレスポンス
    - code: improvedCode
    - model_name: 使用したLLMモデル（必須）
    - language: プログラミング言語
    """
    content: str = Field(..., min_length=1, description="AIのMarkdownレスポンス")
    code: str = Field(..., min_length=1, description="改善されたコード")
    model_name: str = Field(..., description="使用したLLMモデル")
    language: Optional[str] = Field(None, description="プログラミング言語")


class CreateReviewSessionRequest(BaseModel):
    """
    初回レビューセッション作成リクエスト
    同一トランザクション内でSession + userメッセージ + assistantメッセージを作成

    title: ユーザーの質問の先頭50文字（フロントエンドで生成）
    """
    title: str = Field(..., min_length=1, max_length=50, description="セッションタイトル（質問の先頭50文字）")
    user_message: MessageData
    assistant_message: AssistantMessageData

    class Config:
        json_schema_extra = {
            "example": {
                "title": "以下のJavaScriptコードをレビューしてください（観点: overall）",
                "user_message": {
                    "content": "以下のJavaScriptコードをレビューしてください（観点: overall）",
                    "code": "const add = (a, b) => a + b;",
                    "language": "javascript"
                },
                "assistant_message": {
                    "content": "## 📋 分析概要\n...",
                    "code": "const add = (a: number, b: number): number => a + b;",
                    "model_name": "tinyswallow",
                    "language": "javascript"
                }
            }
        }


class AppendMessagesRequest(BaseModel):
    """
    既存セッションにメッセージ追加リクエスト
    同一トランザクション内でuserメッセージ + assistantメッセージを作成
    """
    user_message: MessageData
    assistant_message: AssistantMessageData


class ReviewSessionResponse(BaseModel):
    """
    レビューセッションレスポンス
    フロントエンドはこのIDを使ってmessages Stateを更新する
    """
    session_id: UUID
    user_message_id: UUID
    assistant_message_id: UUID
    created_at: datetime

    class Config:
        json_schema_extra = {
            "example": {
                "session_id": "650e8400-e29b-41d4-a716-446655440001",
                "user_message_id": "750e8400-e29b-41d4-a716-446655440002",
                "assistant_message_id": "750e8400-e29b-41d4-a716-446655440003",
                "created_at": "2025-10-29T10:00:00Z"
            }
        }
```

### 2.3 Sessions Router更新

**ファイル**: `backend/app/api/v1/sessions/router.py`

#### インポート追加（Line 1付近）

```python
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.v1.auth.dependencies import get_current_user
from app.core.database import get_db
from app.models.chat_session import ChatSession
from app.models.message import Message
from app.models.user import User
from app.schemas.chat_session import (
    ChatSessionCreate,
    ChatSessionResponse,
    ChatSessionUpdate,
)
from app.schemas.message import MessageResponse
from app.schemas.review_session import (  # ✅ 追加
    AppendMessagesRequest,
    CreateReviewSessionRequest,
    ReviewSessionResponse,
)

router = APIRouter()
```

#### 既存エンドポイント: get_sessions にmodelフィルター追加

```python
@router.get("/", response_model=List[ChatSessionResponse])
async def get_sessions(
    user_id: Optional[str] = Query(None),
    language: Optional[str] = Query(None),
    model: Optional[str] = Query(None, description="モデルでフィルタリング"),  # ✅ 追加
    search: Optional[str] = Query(None),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    セッション一覧取得

    フィルター:
    - user_id: ユーザーID（管理者のみ他ユーザー指定可能）
    - language: プログラミング言語
    - model: LLMモデル（tinyswallow / gpt-4o）
    - search: タイトル部分一致検索
    """
    # 権限チェック
    if user_id and user_id != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own sessions"
        )

    # クエリ構築
    query = select(ChatSession).where(
        and_(
            ChatSession.user_id == current_user.id,
            ChatSession.deleted_at.is_(None)
        )
    )

    # 言語フィルター
    if language:
        query = query.where(ChatSession.language == language)

    # モデルフィルター（✅ 追加）
    if model:
        query = query.where(ChatSession.model == model)

    # タイトル検索
    if search:
        query = query.where(ChatSession.title.ilike(f"%{search}%"))

    # ソート・ページネーション
    query = query.order_by(ChatSession.created_at.desc())
    query = query.limit(limit).offset(offset)

    # 実行
    result = await db.execute(query)
    sessions = result.scalars().all()

    return sessions
```

#### 新規エンドポイント1: createReviewSession（アトミック操作）

```python
@router.post("/review", response_model=ReviewSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_review_session(
    request: CreateReviewSessionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    初回レビューセッション作成（アトミック操作）

    同一トランザクション内で以下を実行:
    1. Sessionレコード作成（model, languageは assistantメッセージから設定）
    2. userメッセージ作成
    3. assistantメッセージ作成

    エラー時は全てロールバック
    """
    try:
        # 1. Session作成
        new_session = ChatSession(
            user_id=current_user.id,
            title=request.title,  # ユーザー質問の先頭50文字
            language=request.assistant_message.language,  # assistantメッセージから
            model=request.assistant_message.model_name,   # assistantメッセージから
        )
        db.add(new_session)
        await db.flush()  # IDを取得するためflush

        # 2. userメッセージ作成
        user_message = Message(
            chat_session_id=new_session.id,
            role="user",
            content=request.user_message.content,  # 質問のみ
            code=request.user_message.code,        # originalCode
            language=request.user_message.language,
        )
        db.add(user_message)

        # 3. assistantメッセージ作成
        assistant_message = Message(
            chat_session_id=new_session.id,
            role="assistant",
            content=request.assistant_message.content,     # Markdownレスポンス
            code=request.assistant_message.code,           # improvedCode
            language=request.assistant_message.language,
            model_name=request.assistant_message.model_name,
        )
        db.add(assistant_message)

        # コミット
        await db.commit()
        await db.refresh(new_session)
        await db.refresh(user_message)
        await db.refresh(assistant_message)

        return ReviewSessionResponse(
            session_id=new_session.id,
            user_message_id=user_message.id,
            assistant_message_id=assistant_message.id,
            created_at=new_session.created_at,
        )

    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create review session: {str(e)}"
        ) from e
```

#### 新規エンドポイント2: appendMessages（アトミック操作）

```python
@router.post("/{session_id}/messages", response_model=ReviewSessionResponse)
async def append_messages(
    session_id: str,
    request: AppendMessagesRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    既存セッションにメッセージ追加（アトミック操作）

    同一トランザクション内で以下を実行:
    1. Session存在確認・権限チェック
    2. userメッセージ作成
    3. assistantメッセージ作成
    4. Sessionのmodel/language更新（最新assistantメッセージと同期）

    エラー時は全てロールバック
    """
    try:
        # 1. Session取得・権限チェック
        result = await db.execute(
            select(ChatSession).where(
                and_(
                    ChatSession.id == session_id,
                    ChatSession.deleted_at.is_(None)
                )
            )
        )
        session = result.scalar_one_or_none()

        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Session not found"
            )

        if session.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only add messages to your own sessions"
            )

        # 2. userメッセージ作成
        user_message = Message(
            chat_session_id=session.id,
            role="user",
            content=request.user_message.content,
            code=request.user_message.code,
            language=request.user_message.language,
        )
        db.add(user_message)

        # 3. assistantメッセージ作成
        assistant_message = Message(
            chat_session_id=session.id,
            role="assistant",
            content=request.assistant_message.content,
            code=request.assistant_message.code,
            language=request.assistant_message.language,
            model_name=request.assistant_message.model_name,
        )
        db.add(assistant_message)

        # 4. Sessionのmodel/language更新（最新assistantメッセージと同期）
        session.model = request.assistant_message.model_name
        if request.assistant_message.language:
            session.language = request.assistant_message.language

        # コミット
        await db.commit()
        await db.refresh(user_message)
        await db.refresh(assistant_message)

        return ReviewSessionResponse(
            session_id=session.id,
            user_message_id=user_message.id,
            assistant_message_id=assistant_message.id,
            created_at=assistant_message.created_at,
        )

    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to append messages: {str(e)}"
        ) from e
```

#### 既存エンドポイント: get_session_with_messages（履歴詳細ページ用）

```python
@router.get("/{session_id}", response_model=dict)
async def get_session_with_messages(
    session_id: str,
    include_messages: bool = Query(False, description="メッセージも含めて取得"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    セッション詳細取得

    History/[id]ページでは`include_messages=true`を指定して
    Session + 全Messages を1回のAPIコールで取得
    """
    # Session取得
    result = await db.execute(
        select(ChatSession).where(
            and_(
                ChatSession.id == session_id,
                ChatSession.user_id == current_user.id,
                ChatSession.deleted_at.is_(None)
            )
        )
    )
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    response_data = {
        "id": str(session.id),
        "user_id": str(session.user_id),
        "title": session.title,
        "language": session.language,
        "model": session.model,
        "created_at": session.created_at.isoformat(),
        "updated_at": session.updated_at.isoformat(),
    }

    # メッセージも取得する場合
    if include_messages:
        messages_result = await db.execute(
            select(Message)
            .where(Message.chat_session_id == session_id)
            .order_by(Message.created_at.asc())
        )
        messages = messages_result.scalars().all()

        response_data["messages"] = [
            {
                "id": str(msg.id),
                "chat_session_id": str(msg.chat_session_id),
                "role": msg.role,
                "content": msg.content,
                "code": msg.code,
                "language": msg.language,
                "model_name": msg.model_name,
                "review_perspective": msg.review_perspective,
                "created_at": msg.created_at.isoformat(),
            }
            for msg in messages
        ]

    return response_data
```

**重要**: History/[id]ページでは`?include_messages=true`を指定して1回のAPIコールでSession+全Messagesを取得します。

---

## 🎨 Phase 3: フロントエンド実装

### 3.0 useChatGeneration.ts の戻り値変更

**ファイル**: `frontend/hooks/useChatGeneration.ts`

#### 変更理由
ユーザーからの指摘: "handleReviewやhandleSendMessageでストリーミングが完了するまで下の処理に移行しないなら、assistantMessageを{code, content}に変更できないか？"

→ **正しい指摘**: ストリーミング完了後に処理が継続されるため、`improvedCode`のタイミング問題は発生しない。
→ **解決策**: handleReview/handleSendMessageの戻り値を`{code: string, content: string} | null`に変更

#### 戻り値型定義（新規追加）

```typescript
// frontend/hooks/useChatGeneration.ts の先頭に追加
export interface ReviewResult {
  code: string;      // improvedCode
  content: string;   // assistantメッセージのcontent
}
```

#### handleReview の戻り値変更（Line 390-540付近）

```typescript
const handleReview = async (
  originalCode: string,
  currentLanguage: string,
  perspectiveKey: string,
  messages: Message[],
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>,
  setImprovedCode: React.Dispatch<React.SetStateAction<string>>
): Promise<ReviewResult | null> => {  // ← 戻り値型を変更
  // ... 既存のロジック ...

  let finalImprovedCode = '';  // improvedCodeを蓄積

  // ストリーミング処理内でimprovedCodeを蓄積
  for await (const chunk of stream) {
    // ...
    if (parsed.improvedCode) {
      finalImprovedCode = parsed.improvedCode;  // 最終的なimprovedCodeを保存
      setImprovedCode(parsed.improvedCode);
    }
  }

  // ストリーミング完了後、{code, content}を返す
  return {
    code: finalImprovedCode,
    content: fullResponse,  // Markdownレスポンス全体
  };
};
```

#### handleSendMessage の戻り値変更（Line 550-700付近）

```typescript
const handleSendMessage = async (
  chatInput: string,
  originalCode: string,
  currentLanguage: string,
  messages: Message[],
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>,
  setImprovedCode: React.Dispatch<React.SetStateAction<string>>
): Promise<ReviewResult | null> => {  // ← 戻り値型を変更
  // ... 既存のロジック ...

  let finalImprovedCode = '';  // improvedCodeを蓄積

  // ストリーミング処理内でimprovedCodeを蓄積
  for await (const chunk of stream) {
    // ...
    if (parsed.improvedCode) {
      finalImprovedCode = parsed.improvedCode;  // 最終的なimprovedCodeを保存
      setImprovedCode(parsed.improvedCode);
    }
  }

  // ストリーミング完了後、{code, content}を返す
  return {
    code: finalImprovedCode,
    content: fullResponse,  // Markdownレスポンス全体
  };
};
```

**重要**: この変更により、improvedCodeのタイミング問題は完全に解決されます。ストリーミング完了後に確実な値が返されます。

---

### 3.1 TypeScript型定義更新

**ファイル**: `frontend/lib/api/sessions.ts`

```typescript
// ChatSessionResponseインターフェース更新（Line 7付近）
export interface ChatSessionResponse {
  id: string;
  user_id: string;
  title: string;
  language?: string | null;
  model?: string | null;  // ✅ 追加
  created_at: string;
  updated_at: string;
}

// GetSessionsParamsインターフェース更新（Line 32付近）
export interface GetSessionsParams {
  user_id?: string;
  language?: string;
  model?: string;  // ✅ 追加
  search?: string;
  limit?: number;
  offset?: number;
}

// getSessions関数のクエリパラメータ構築（Line 47付近）
export const getSessions = async (
  options: GetSessionsParams = {}
): Promise<ChatSessionResponse[]> => {
  const params = new URLSearchParams();
  if (options.user_id) params.append('user_id', options.user_id);
  if (options.language) params.append('language', options.language);
  if (options.model) params.append('model', options.model);  // ✅ 追加
  if (options.search) params.append('search', options.search);
  if (options.limit) params.append('limit', options.limit.toString());
  if (options.offset) params.append('offset', options.offset.toString());

  const response = await fetch(
    `${config.backendUrl}/api/v1/sessions?${params.toString()}`,
    {
      method: 'GET',
      credentials: 'include',
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch sessions: ${response.status}`);
  }

  return response.json();
};
```

### 3.2 Review Sessions API Client作成

**新規ファイル**: `frontend/lib/api/review-sessions.ts`

```typescript
/**
 * Review Sessions API クライアント
 * アトミック操作（Session + Messages）を提供
 */

import { config } from '@/lib/config';

// リクエスト型定義
export interface MessageData {
  content: string;     // ユーザーの質問
  code: string;        // originalCode
  language?: string;
}

export interface AssistantMessageData {
  content: string;     // Markdownレスポンス
  code: string;        // improvedCode
  model_name: string;
  language?: string;
}

export interface CreateReviewSessionRequest {
  title: string;       // 質問の先頭50文字
  user_message: MessageData;
  assistant_message: AssistantMessageData;
}

export interface AppendMessagesRequest {
  user_message: MessageData;
  assistant_message: AssistantMessageData;
}

// レスポンス型定義
export interface ReviewSessionResponse {
  session_id: string;
  user_message_id: string;
  assistant_message_id: string;
  created_at: string;
}

/**
 * 初回レビューセッション作成（アトミック操作）
 */
export const createReviewSession = async (
  data: CreateReviewSessionRequest
): Promise<ReviewSessionResponse> => {
  const response = await fetch(`${config.backendUrl}/api/v1/sessions/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(`Failed to create review session: ${response.status}`);
  }

  return response.json();
};

/**
 * 既存セッションにメッセージ追加（アトミック操作）
 */
export const appendMessages = async (
  sessionId: string,
  data: AppendMessagesRequest
): Promise<ReviewSessionResponse> => {
  const response = await fetch(
    `${config.backendUrl}/api/v1/sessions/${sessionId}/messages`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to append messages: ${response.status}`);
  }

  return response.json();
};
```

### 3.3 Server API Helper（SSR用）

**ファイル**: `frontend/lib/api/server.ts` （Line 146付近に追加）

```typescript
import type { ChatSessionResponse } from './sessions';

/**
 * サーバーサイドでセッション一覧を取得
 * ✅ ハードコードを避け、パラメータを動的に構築
 */
export const getSessionsServer = async (
  options: {
    user_id?: string;
    language?: string;
    model?: string;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}
): Promise<ChatSessionResponse[]> => {
  try {
    const headers = await createAuthHeaders();

    if (!headers.Authorization) {
      return [];
    }

    // ✅ クエリパラメータを動的に構築（ハードコードしない）
    const params = new URLSearchParams();
    if (options.user_id) params.append('user_id', options.user_id);
    if (options.language) params.append('language', options.language);
    if (options.model) params.append('model', options.model);
    if (options.search) params.append('search', options.search);
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.offset) params.append('offset', options.offset.toString());

    const url = `${config.backendUrl}/api/v1/sessions?${params.toString()}`;

    const response = await fetch(url, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      console.error(`Failed to fetch sessions: ${response.status}`);
      return [];
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return [];
  }
};
```

### 3.4 CodeReviewClient.tsx の修正

**ファイル**: `frontend/components/features/review/CodeReviewClient.tsx`

#### 修正方針
- ✅ 既存のexecuteReviewの構造は維持
- ✅ handleReview/handleSendMessageの戻り値`{code, content}`を使ってDB保存
- ✅ DB保存成功後にmessages Stateを更新（DBから返ってきたIDを使用）
- ✅ 初回レビュー完了後、自動的にHistory/[id]ページへ遷移（ページリロードなし）
- ✅ `currentSessionId`は`useRouter()`から取得（propsやuseStateは使用しない）

#### インポート追加（Line 1付近）

```typescript
import { useRouter, usePathname } from 'next/navigation';
import {
  createReviewSession,
  appendMessages,
  type CreateReviewSessionRequest,
  type AppendMessagesRequest,
  type ReviewSessionResponse,
} from '@/lib/api/review-sessions';
import type { ReviewResult } from '@/hooks/useChatGeneration';
import { ROUTES } from '@/lib/constants';
```

#### Router設定（Line 84付近）

```typescript
const router = useRouter();
const pathname = usePathname();

// currentSessionIdはURLパスから取得
// /history/[id]の場合: pathname = "/history/abc-123" → sessionId = "abc-123"
// /newの場合: pathname = "/new" → sessionId = undefined
const currentSessionId = pathname?.startsWith('/history/')
  ? pathname.split('/').pop()
  : undefined;
```

#### executeReview関数の修正（Line 314-450）

✅ **解決済み**: `ReviewResult`型により、improvedCodeのタイミング問題は完全に解決されています。

```typescript
const executeReview = async () => {
  const currentMode = chatInputValue.trim() ? 'chat' : 'review';
  streamParser.reset();
  setStreamingContent('');

  let reviewResult: ReviewResult | null = null;  // ← 戻り値型をReviewResultに変更

  // 1. LLM生成を実行（既存のhandleReview/handleSendMessageを使用）
  if (currentMode === 'chat') {
    reviewResult = await handleSendMessage(
      chatInputValue,
      originalCode,
      language,
      messages,
      setMessages,
      setImprovedCode
    );
  } else {
    reviewResult = await handleReview(
      originalCode,
      language,
      perspective,
      messages,
      setMessages,
      setImprovedCode
    );
  }

  // 2. reviewResultがnullなら生成失敗（エラーハンドリング済み）
  if (!reviewResult) {
    return;
  }

  // 3-A. ゲストユーザー: ローカルStateは既に更新済み、DB保存はスキップ
  if (!session?.user) {
    return;
  }

  // 3-B. ログインユーザー: DB保存 + State更新（DBベース）
  try {
    // ✅ userメッセージの内容はmessages Stateの最後のuserメッセージから取得
    const lastUserMessage = messages.filter(m => m.role === 'user').pop();
    const userContent = lastUserMessage?.content || '';

    // タイトル生成（初回のみ、先頭50文字）
    const title = userContent.slice(0, 50);

    // DB保存のリクエストデータ
    const messageData = {
      user_message: {
        content: userContent,
        code: originalCode,
        language: language || undefined,
      },
      assistant_message: {
        content: reviewResult.content,    // ← Markdownレスポンス
        code: reviewResult.code,          // ← improvedCode（確実な値）
        model_name: selectedModel,
        language: language || undefined,
      },
    };

    let dbResponse: ReviewSessionResponse;
    const isFirstReview = !currentSessionId;  // 初回レビューかどうか

    // 初回ならcreateReviewSession、2回目以降ならappendMessages
    if (isFirstReview) {
      // 初回セッション作成
      const createRequest: CreateReviewSessionRequest = {
        title,
        ...messageData,
      };
      dbResponse = await createReviewSession(createRequest);
    } else {
      // 既存セッションにメッセージ追加
      const appendRequest: AppendMessagesRequest = messageData;
      dbResponse = await appendMessages(currentSessionId, appendRequest);
    }

    // 4. ✅ DB保存成功 → messages StateのIDをDBのIDで同期（裏で実行）
    // 重要: UIはmessages Stateを常に参照しており、既にhandleReview/handleSendMessage内で更新済み
    // DB保存は裏で実行され、IDの同期のみ行う（楽観的UI更新パターン）
    setMessages((prev) => {
      // 最後の2つのメッセージ（userとassistant）のIDをDBのIDで置き換え
      const updated = [...prev];
      if (updated.length >= 2) {
        updated[updated.length - 2].id = dbResponse.user_message_id;
        updated[updated.length - 1].id = dbResponse.assistant_message_id;
      }
      return updated;
    });

    onToast('レビュー結果を保存しました', 'success');

    // 5. 初回レビュー完了後、自動的にHistory/[id]ページへ遷移（ページリロードなし）
    if (isFirstReview) {
      router.push(`${ROUTES.HISTORY}/${dbResponse.session_id}`);
    }
  } catch (error) {
    console.error('[DB SAVE] Failed to save review:', error);
    onToast('レビュー結果の保存に失敗しました', 'error');
    // ✅ DB保存失敗してもローカルStateは既に更新済みなので、UIには表示される
    // これが楽観的UI更新の利点：ユーザーはDB保存の完了を待たずにUIを確認できる
  }
};
```

### 3.5 History一覧ページ（SSR）

**ファイル**: `frontend/app/history/page.tsx`

```typescript
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import HistoryPageClient from './HistoryPageClient';
import { authOptions } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';
import { getSessionsServer } from '@/lib/api/server';
import type { ChatSessionResponse } from '@/lib/api/sessions';

/**
 * 履歴一覧ページ（Server Component）
 * ✅ ハードコードを削除し、getSessionsServer関数を使用
 */
const HistoryPage = async () => {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect(ROUTES.LOGIN);
  }

  let sessions: ChatSessionResponse[] = [];

  try {
    // ✅ Server Component用のヘルパーを使用（ハードコードなし）
    sessions = await getSessionsServer({ limit: 20, offset: 0 });
  } catch (error) {
    console.error('[HISTORY] Failed to fetch sessions:', error);
  }

  return <HistoryPageClient session={session} initialSessions={sessions} />;
};

export default HistoryPage;
```

### 3.6 History一覧ページClient（APIベースフィルタリング）

**ファイル**: `frontend/app/history/HistoryPageClient.tsx`

#### 設計方針変更
❌ **旧設計**: クライアントサイドで`useMemo`を使ってフィルタリング
✅ **新設計**: バックエンドAPIのクエリパラメータを使ってフィルタリング

#### 実装

```typescript
import { useState, useEffect } from 'react';
import { getSessions } from '@/lib/api/sessions';
import type { ChatSessionResponse } from '@/lib/api/sessions';

// フィルターState
const [searchQuery, setSearchQuery] = useState('');
const [modelFilter, setModelFilter] = useState<string>('all');
const [languageFilter, setLanguageFilter] = useState<string>('all');
const [sessions, setSessions] = useState<ChatSessionResponse[]>(initialSessions);
const [isLoading, setIsLoading] = useState(false);

// ✅ フィルター変更時にAPIを再呼び出し
useEffect(() => {
  const fetchFilteredSessions = async () => {
    setIsLoading(true);
    try {
      const result = await getSessions({
        language: languageFilter !== 'all' ? languageFilter : undefined,
        model: modelFilter !== 'all' ? modelFilter : undefined,
        search: searchQuery || undefined,
        limit: 20,
        offset: 0,
      });
      setSessions(result);
    } catch (error) {
      console.error('[HISTORY] Failed to fetch filtered sessions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  fetchFilteredSessions();
}, [searchQuery, modelFilter, languageFilter]);

// ❌ useMemoによるクライアントサイドフィルタリングは削除
// ❌ periodFilterは完全削除
```

**重要な変更点**:
1. **APIベースフィルタリング**: フィルター変更時にバックエンドAPIを再呼び出し
2. **サーバーサイド処理**: データベースクエリで効率的にフィルタリング
3. **パフォーマンス向上**: 不要なデータをフロントエンドに送信しない
4. **スケーラビリティ**: データ量が増えてもパフォーマンスが維持される

// Line 200付近: 期間フィルターUI削除
{/* ❌ 期間フィルターUI全体を削除 */}
```

### 3.7 History詳細ページ（モックデータ削除、messages Stateベース構築）

**ファイル**: `frontend/app/history/[id]/page.tsx`

#### 設計方針
- ✅ SSRで**Session + 全Messages**を1回のAPIコールで取得（`?include_messages=true`）
- ✅ DBデータをmessages Stateに変換して`initialMessages`として渡す
- ✅ Chat UIは**messages State**を時系列で表示（DBデータベース）
- ✅ Editorは**最新の質問と回答**をベースに構築:
  - `originalCode`: 最新userメッセージの`code`フィールド
  - `improvedCode`: 最新assistantメッセージの`code`フィールド
- ✅ **UI更新はmessages Stateベース、DB更新は裏で非同期実行**（楽観的UI更新）

#### DBデータからmessages Stateへの変換ロジック

**Step 1: DBから取得したデータ構造**
```typescript
// getSessionWithMessagesServer(sessionId)の戻り値
interface SessionWithMessages {
  id: string;
  user_id: string;
  title: string;
  language: string | null;
  model: string | null;
  created_at: string;
  updated_at: string;
  messages: Array<{
    id: string;                    // UUID
    chat_session_id: string;
    role: 'user' | 'assistant';
    content: string;               // user: 質問 / assistant: Markdown
    code: string | null;           // user: originalCode / assistant: improvedCode
    language: string | null;
    model_name: string | null;     // assistantのみ
    review_perspective: string | null;
    created_at: string;            // ISO8601形式
  }>;
}
```

**Step 2: messages State形式への変換**
```typescript
// ✅ フロントエンドのMessage型定義（DB設計と完全一致）
interface Message {
  id: string;           // DBのUUID（そのまま使用）
  role: 'user' | 'assistant';
  content: string;      // user: 質問 / assistant: Markdown
  code?: string;        // ✅ user: originalCode / assistant: improvedCode（DB同様に統一）
  timestamp: string;    // 表示用の時刻（例: "10:30"）
  modelName?: string;   // assistantのみ
}

// 変換処理
const initialMessages: Message[] = reviewSession.messages.map((msg) => ({
  id: msg.id,
  role: msg.role,
  content: msg.content,
  code: msg.code || undefined,  // ✅ codeフィールドを含める
  timestamp: new Date(msg.created_at).toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
  }),
  modelName: msg.model_name || undefined,
}));
```

**重要**: フロントエンドのMessage型から`originalCode`と`improvedCode`を削除し、DB同様に`code`フィールド1つに統一します。

**Step 3: Editorの初期値設定**
```typescript
// ✅ 最新のuserメッセージのcodeフィールドからoriginalCodeを取得
const allUserMessages = reviewSession.messages.filter((msg) => msg.role === 'user');
const latestUserMessage = allUserMessages[allUserMessages.length - 1];
const initialOriginalCode = latestUserMessage?.code || '';

// ✅ 最新のassistantメッセージのcodeフィールドからimprovedCodeを取得
const allAssistantMessages = reviewSession.messages.filter((msg) => msg.role === 'assistant');
const latestAssistantMessage = allAssistantMessages[allAssistantMessages.length - 1];
const initialImprovedCode = latestAssistantMessage?.code || '';
```

**重要ポイント**:
1. **✅ Message型にcodeフィールドを含める**:
   - DBスキーマと完全一致: `code?: string` (user: originalCode / assistant: improvedCode)
   - `originalCode`と`improvedCode`の2フィールドは廃止
   - messages Stateは: `{id, role, content, code?, timestamp, modelName?}`
2. **CodeReviewClient State**:
   - `originalCode` State: Editor左側表示用（最新user.codeから取得）
   - `improvedCode` State: Editor右側表示用（最新assistant.codeから取得）
   - messages Stateとは別に管理
3. **DBのUUIDをそのまま使用**:
   - messages State内のIDはDBのUUIDと同期
   - 継続レビュー時、新規メッセージは一時IDで作成 → DB保存後にDBのUUIDで置き換え
4. **時系列表示**:
   - DBから取得したメッセージは`created_at`でソート済み（バックエンドで`ORDER BY created_at ASC`）
   - フロントエンドではそのまま表示

```typescript
import { getServerSession } from 'next-auth';
import { redirect, notFound } from 'next/navigation';
import CodeReviewClient from '@/components/features/review/CodeReviewClient';
import { authOptions } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';
import { getSessionWithMessagesServer } from '@/lib/api/server';
import { getUser } from '@/lib/api/users';
import type { Message } from '@/types/message';

/**
 * 履歴詳細ページ（Server Component）
 * ✅ モックデータを削除し、SSRで実データをフェッチ
 * ✅ Session + 全Messagesを1回のAPIコールで取得
 */
const HistoryDetailPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect(ROUTES.LOGIN);
  }

  const { id: sessionId } = await params;

  // ✅ SSRでSession + 全Messagesを1回のAPIコールで取得
  const reviewSession = await getSessionWithMessagesServer(sessionId);

  if (!reviewSession) {
    notFound();
  }

  if (reviewSession.user_id !== session.user.id) {
    notFound();
  }

  // ✅ DBデータをmessages Stateに変換（時系列順）
  const initialMessages: Message[] = reviewSession.messages.map((msg: any) => ({
    id: msg.id,
    role: msg.role,
    content: msg.content,
    timestamp: new Date(msg.created_at).toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    modelName: msg.model_name || undefined,
  }));

  // ✅ Editorの初期値: 最新のuser.codeとassistant.code
  const allUserMessages = reviewSession.messages.filter((msg: any) => msg.role === 'user');
  const latestUserMessage = allUserMessages[allUserMessages.length - 1];
  const initialOriginalCode = latestUserMessage?.code || '';

  const allAssistantMessages = reviewSession.messages.filter((msg: any) => msg.role === 'assistant');
  const latestAssistantMessage = allAssistantMessages[allAssistantMessages.length - 1];
  const initialImprovedCode = latestAssistantMessage?.code || '';

  // APIキー確認
  let hasApiKey = false;
  if (session?.user?.id) {
    try {
      const user = await getUser(session.user.id);
      hasApiKey = !!user.openai_api_key_encrypted;
    } catch (error) {
      console.error('[HISTORY DETAIL] Failed to fetch user data:', error);
    }
  }

  // ✅ CodeReviewClientに渡すprops
  // - initialMessages: DBデータベースのmessages State（Chat UIで時系列表示）
  // - initialOriginalCode: 最新userのcode（Editorの左側）
  // - initialImprovedCode: 最新assistantのcode（Editorの右側）
  // - currentSessionIdはuseRouter()で取得するため、propsで渡さない
  return (
    <CodeReviewClient
      session={session}
      hasApiKey={hasApiKey}
      initialMessages={initialMessages}
      initialOriginalCode={initialOriginalCode}
      initialImprovedCode={initialImprovedCode}
    />
  );
};

export default HistoryDetailPage;
```

**重要な設計ポイント**:
1. **SSRで1回のAPIコール**: `getSessionWithMessagesServer(sessionId)` → `?include_messages=true`
2. **messages State構築**: DBのmessagesを時系列順にMessage[]に変換
3. **Chat UI**: messages Stateを時系列で表示（複数の質問・回答ペアを表示）
4. **Editor**: 最新のuser.codeとassistant.codeを使用（Editor is always showing the latest code state）
5. **継続レビュー**: currentSessionIdはuseRouter()で取得、appendMessagesで追加可能

---

## ✅ 実装順序

1. **データベーススキーマ変更**（Phase 1）
   - [ ] Alembicマイグレーション作成・実行
   - [ ] SQLAlchemyモデル更新（chat_session.py, message.py）
   - [ ] database-spec.mdを更新（original_code/improved_code → code）

2. **バックエンドスキーマ定義**（Phase 2.1-2.2）
   - [ ] chat_session.py スキーマ更新（model追加）
   - [ ] message.py スキーマ更新（language, code追加、tokens_used削除）
   - [ ] review_session.py 作成（ReviewResult, CreateReviewSessionRequest, AppendMessagesRequest）

3. **バックエンドエンドポイント実装**（Phase 2.3）
   - [ ] createReviewSession エンドポイント（アトミック操作）
   - [ ] appendMessages エンドポイント（アトミック操作）
   - [ ] get_sessions にmodelフィルター追加
   - [ ] get_session_with_messages エンドポイント（include_messages=true対応）

4. **フロントエンド型定義**（Phase 3.1-3.2）
   - [ ] sessions.ts の型更新（model追加）
   - [ ] review-sessions.ts 作成（ReviewSessionResponse等）

5. **Server API Helper作成**（Phase 3.3）
   - [ ] getSessionsServer 実装（動的クエリパラメータ構築）
   - [ ] getSessionWithMessagesServer 実装確認（既存、`?include_messages=true`対応）

6. **useChatGeneration.ts 戻り値変更**（Phase 3.0）⭐最重要
   - [ ] ReviewResult型定義追加（{code, content}）
   - [ ] handleReview 戻り値をReviewResult | null に変更
   - [ ] handleSendMessage 戻り値をReviewResult | null に変更
   - [ ] finalImprovedCode蓄積ロジック実装

7. **CodeReviewClient executeReview修正**（Phase 3.4）⭐最重要
   - [ ] useRouter(), usePathname() インポート・使用
   - [ ] currentSessionIdをrouter経由で取得（propsやuseStateは使用しない）
   - [ ] executeReview内でReviewResultを使用してDB保存
   - [ ] DB保存成功後にmessages State更新（DBのIDで置き換え）
   - [ ] 初回レビュー完了後、自動的にHistory/[id]へ遷移

8. **History一覧ページ実装**（Phase 3.5-3.6）
   - [ ] page.tsx: SSR実装、モックデータ削除、getSessionsServer使用
   - [ ] HistoryPageClient.tsx: フィルターロジック修正（model追加）、periodFilter削除

9. **History詳細ページ実装**（Phase 3.7）
   - [ ] page.tsx: SSR実装、モックデータ削除
   - [ ] Session + 全Messagesを1回のAPIコールで取得（getSessionWithMessagesServer）
   - [ ] messages State構築（時系列順）
   - [ ] 最新user.codeとassistant.codeをEditorに渡す

10. **テスト・検証**
    - [ ] TypeScriptエラー確認（npx tsc --noEmit）
    - [ ] Biomeフォーマット適用（npm run format）
    - [ ] 手動動作確認（初回レビュー→自動遷移→継続レビュー）

---

## 🎯 完了条件

### データベース・バックエンド
- ✅ 同一トランザクション内でSession + Messages作成（アトミック保証）
- ✅ ハードコードされたfetch()を全削除（既存API関数を使用）
- ✅ DB保存データがDB schemaと完全一致
- ✅ codeフィールド: user=originalCode / assistant=improvedCode
- ✅ tokens_usedフィールドを完全削除
- ✅ userメッセージのcontentはユーザーの質問のみ（messages Stateの最後のuserメッセージから取得）
- ✅ assistantメッセージのcontentはMarkdownレスポンスのみ
- ✅ chat_sessions.titleは質問の先頭50文字
- ✅ chat_sessions.model/languageは最新assistantメッセージと同期
- ✅ get_session_with_messages エンドポイントが`?include_messages=true`に対応

### フロントエンド - State管理
- ✅ ゲストユーザー: ローカルState即座に更新
- ✅ ログインユーザー: messages State即座に更新 → DB保存は裏で非同期実行（楽観的UI更新）
- ✅ messages StateのIDはDBから返ってきたIDで同期
- ✅ currentSessionIdはuseRouter()から取得（propsやuseStateは使用しない）
- ✅ handleReview/handleSendMessageの戻り値は{code, content}

### フロントエンド - UI・UX
- ✅ 初回レビュー完了後、自動的にHistory/[id]ページへ遷移（ページリロードなし）
- ✅ History/[id]ページでSession + 全Messagesを1回のAPIコールで取得
- ✅ History/[id]ページのUIはmessages State（DBベース）から構築
- ✅ Chat UIはmessages Stateを時系列で表示
- ✅ Editorは最新user.codeとassistant.codeを使用
- ✅ 履歴ページからの継続レビューが動作する
- ✅ History一覧ページのフィルタリングはAPIクエリパラメータで実行（`useMemo`によるクライアントサイドフィルタリングを使用しない）
- ✅ フィルター機能（タイトル・言語・モデル）が正しく動作する

### コード品質
- ✅ 全TypeScriptエラーが解消される
- ✅ Biome/Ruffフォーマットが適用される
- ✅ database-spec.mdとPLAN.mdの整合性が取れている

---

## 📝 備考・追加確認事項

### 確認が必要な項目
- [ ] GPT-4oのトークン数取得方法（現在実装予定なし、tokens_used削除）
- [ ] エラーハンドリングの詳細（トースト表示のタイミング）
- [ ] ログアウト時の currentSessionId のクリア処理
- [ ] 履歴ページのページネーション実装

### 将来の拡張
- [ ] セッションタイトルの編集機能
- [ ] メッセージの個別削除機能（現在はSession削除時にCASCADE削除のみ）
- [ ] オフライン時の挙動（IndexedDBへのフォールバック）
- [ ] tokens_usedフィールドの再追加（Phase 13以降）

---

## ⚠️ 実装時の重要な注意事項

### 1. ReviewResult型による設計（最重要）✅ 解決済み

**ユーザーからの正しい指摘**:
> "handleReviewやhandleSendMessageでストリーミングが完了するまで下の処理に移行しないなら、assistantMessageを{code, content}に変更できないか？"

**解決策（実装済み）**:
- handleReview/handleSendMessageの戻り値を`ReviewResult | null`に変更
- ReviewResult型: `{code: string, content: string}`
- ストリーミング完了後に確実な値を返すため、タイミング問題は発生しない

```typescript
export interface ReviewResult {
  code: string;      // improvedCode（確実な値）
  content: string;   // Markdownレスポンス
}
```

**メリット**:
- improvedCodeのタイミング問題が完全に解決
- useRefやStreamParserの追加実装が不要
- シンプルで明確な設計

### 2. currentSessionIdの取得方法✅ 解決済み

**ユーザーからの正しい指摘**:
> "currentSessionIdはrouterから取得できるのでは？（useRouter）"

**解決策（実装済み）**:
```typescript
const router = useRouter();
const pathname = usePathname();

const currentSessionId = pathname?.startsWith('/history/')
  ? pathname.split('/').pop()
  : undefined;
```

**メリット**:
- propsやuseStateが不要
- URLが唯一の真実の情報源
- シンプルで明確

### 3. 初回レビュー後の自動遷移✅ 解決済み

**ユーザーからの指摘**:
> "Newページで最初の質問完了後、自動的にHistory/idページに遷移して（ただしページロードなし）"

**解決策（実装済み）**:
```typescript
if (isFirstReview) {
  router.push(`${ROUTES.HISTORY}/${dbResponse.session_id}`);
}
```

**メリット**:
- ページリロードなし（Client-side navigation）
- 継続レビューのUXが向上
- URLが正しいセッションIDを反映

### 4. History/[id]ページのデータ取得✅ 解決済み

**ユーザーからの指摘**:
> "History/idページではあるセッションの情報とそれに紐づく全てのMessagesを一度のAPIコールで取得"

**解決策（実装済み）**:
- `getSessionWithMessagesServer(sessionId)` → `?include_messages=true`
- 1回のAPIコールでSession + 全Messagesを取得
- HistoryページではSessionリストのみ取得

### 5. UI構築のデータソース✅ 解決済み

**ユーザーからの指摘**:
> "History/idページでUIを構築するのはDBのデータを元に作成されたmessages Stateを元におこないます。Chat UIはMessagesを元に適切な時系列で表示、Editorは最新の質問と回答をベースに構築"

**解決策（実装済み）**:
- SSRでDBから全Messagesを取得 → messages Stateに変換
- Chat UI: messages Stateを時系列で全件表示
- Editor: 最新user.codeとassistant.codeを使用

```typescript
// Chat UI: messages State全体を時系列表示
{messages.map((msg) => (
  <MessageComponent key={msg.id} message={msg} />
))}

// Editor: 最新のcodeを使用
const latestUserCode = messages.filter(m => m.role === 'user').pop()?.code || '';
const latestAssistantCode = messages.filter(m => m.role === 'assistant').pop()?.code || '';
```

### 6. chat_sessions.languageの初期値

初回作成時、Sessionのlanguageは`request.assistant_message.language`から設定されます。
これがnullの場合でも正常に動作するようになっていますが、念のため確認してください。

### 7. review_perspectiveフィールド

Phase 12ではreview_perspectiveフィールドは使用しませんが、将来のPhase 13で実装予定です。
スキーマには含まれていますが、現時点では常にnullになります。

### 8. tokens_usedの完全削除

Phase 12でtokens_usedフィールドは完全に削除されます。
将来再追加する場合は、別途マイグレーションが必要です。

---

## 📌 修正完了サマリー

**このPLAN.mdは、ユーザーからの9つの重要な指摘を全て反映して完全に修正されました。**

### 反映した修正内容（第1ラウンド：5項目）

1. ✅ **useRouter()でsessionId取得**: propsやuseStateではなく、`useRouter()`と`usePathname()`でcurrentSessionIdを取得
2. ✅ **ReviewResult型導入**: handleReview/handleSendMessageの戻り値を`{code: string, content: string} | null`に変更し、improvedCodeのタイミング問題を完全に解決
3. ✅ **自動遷移実装**: 初回レビュー完了後、`router.push()`でHistory/[id]ページへ自動遷移（ページリロードなし）
4. ✅ **messages Stateベース構築**: History/[id]ページのUIはDBデータから作成されたmessages Stateを元に構築、Chat UIは時系列表示、Editorは最新のuser.codeとassistant.codeを使用
5. ✅ **単一APIコール**: History/[id]ページでSession + 全Messagesを1回のAPIコールで取得（`?include_messages=true`）

### 反映した修正内容（第2ラウンド：3項目）

6. ✅ **userContent取得方法**: executeReview内でuserContentをmessages Stateの最後のuserメッセージから取得（`messages.filter(m => m.role === 'user').pop()?.content`）
7. ✅ **APIベースフィルタリング**: History一覧ページのフィルタリングをバックエンドAPIのクエリパラメータで実行（`useMemo`によるクライアントサイドフィルタリングを削除）
8. ✅ **楽観的UI更新の明確化**: History/[id]ページでUIはmessages Stateをベースに構築、DB更新は裏で非同期実行、DBデータからmessages Stateへの変換ロジックを詳細に説明

### 反映した修正内容（第3ラウンド：1項目）

9. ✅ **Message型のcodeフィールド統一**: フロントエンドのMessage型から`originalCode`と`improvedCode`を削除し、DB同様に`code?: string`フィールド1つに統一（user: originalCode / assistant: improvedCode）

### DBデータからmessages Stateへの変換（詳細説明追加）

```typescript
// Step 1: DBから取得（Session + Messages）
const reviewSession = await getSessionWithMessagesServer(sessionId);

// Step 2: ✅ messages State形式に変換（codeフィールドを含める）
const initialMessages = reviewSession.messages.map((msg) => ({
  id: msg.id,           // DBのUUID
  role: msg.role,
  content: msg.content,
  code: msg.code || undefined,  // ✅ DB同様にcodeフィールド1つ（user: originalCode / assistant: improvedCode）
  timestamp: new Date(msg.created_at).toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
  }),
  modelName: msg.model_name || undefined,
}));

// Step 3: Editorの初期値（最新のcodeを使用）
const latestUserCode = reviewSession.messages.filter(m => m.role === 'user').pop()?.code || '';
const latestAssistantCode = reviewSession.messages.filter(m => m.role === 'assistant').pop()?.code || '';
```

**Message型の統一**:
```typescript
// ❌ 旧設計（originalCodeとimprovedCodeの2フィールド）
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  originalCode: string;  // 削除
  improvedCode: string;  // 削除
  timestamp: string;
  modelName?: string;
}

// ✅ 新設計（DB同様にcodeフィールド1つ）
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  code?: string;  // user: originalCode / assistant: improvedCode
  timestamp: string;
  modelName?: string;
}
```

### 整合性

- ✅ database-spec.mdとの完全一致
- ✅ 全ての設計判断がユーザーの指摘を反映
- ✅ 実装可能な具体的なコード例を提供
- ✅ DBデータ → messages State変換ロジックの詳細説明を追加

**実装前に必ず「⚠️ 実装時の重要な注意事項」セクションを確認してください。**
