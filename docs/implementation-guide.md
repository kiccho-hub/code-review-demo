# 実装ガイド

## 📋 目次

- [開発原則](#開発原則)
- [コード品質管理](#コード品質管理)
- [プロジェクト構成](#プロジェクト構成)
- [フロントエンド開発](#フロントエンド開発)
- [バックエンド開発](#バックエンド開発)
- [データベース開発](#データベース開発)
- [セキュリティ実装](#セキュリティ実装)
- [インフラストラクチャ](#インフラストラクチャ)
- [開発コマンド](#開発コマンド)

---

## 🏗 開発原則

### MVP開発方針
- ✅ 仕様書に忠実な実装
- ✅ エラーハンドリングの徹底
- ✅ セキュリティファースト
- ❌ 過度な抽象化・最適化
- ❌ 仕様書にない機能追加

### 定数定義

```typescript
// ブレークポイント定義（theme/breakpoints.ts）
export const breakpoints = {
  values: {
    xs: 0,      // モバイル
    sm: 480,    // 大型モバイル
    md: 768,    // タブレット
    lg: 1024,   // デスクトップ
    xl: 1280,   // 大型デスクトップ
    xxl: 1536   // ワイドスクリーン
  }
};

// 文字数制限（lib/constants.ts）
export const CHARACTER_LIMITS = {
  INPUT: {
    GUEST: 1000,         // ゲストユーザー
    AUTHENTICATED: 20000, // ログインユーザー
  },
  PROMPT_TOTAL: {
    GUEST: 20000,        // ゲスト総量
    AUTHENTICATED: 50000, // ログイン総量
  },
} as const;

// モデル定義
export const MODELS = {
  TINYSWALLOW: 'TinySwallow-1.5B',
  GPT4O: 'GPT-4o'
} as const;
```

---

## 🔍 コード品質管理

### TypeScript/JavaScript
- **フォーマッター**: Biome
- **設定**: `biome.json`
- **実行**: `npm run format`

### Python
- **フォーマッター**: Ruff
- **設定**: `pyproject.toml`
- **実行**: `ruff format .`

---

## 📁 プロジェクト構成

### フロントエンド（Phase 11で再編成済み）

```
frontend/
├── app/                    # Next.js 15 App Router
│   ├── api/
│   │   └── backend-proxy/  # バックエンドプロキシ
│   ├── new/                # 新規レビューページ
│   ├── history/            # 履歴管理
│   ├── settings/           # 設定ページ
│   └── login/              # ログイン
│
├── components/
│   ├── features/           # ページ単位で整理
│   │   ├── new/            # /newページ専用
│   │   │   ├── banner/     # バナー系
│   │   │   ├── chat/       # チャット系
│   │   │   ├── input/      # 入力系
│   │   │   └── model/      # モデル選択
│   │   ├── history/        # /historyページ専用
│   │   ├── settings/       # /settingsページ専用
│   │   ├── review/         # 共有コンポーネント
│   │   └── shared/         # 複数ページで共有
│   ├── layout/             # レイアウト
│   └── ui/                 # 汎用UI
│
├── lib/
│   ├── services/           # サービス層
│   │   └── tinyswallow.ts  # TinySwallow統合
│   ├── api/                # APIクライアント
│   ├── security/           # セキュリティ
│   └── constants.ts        # 定数定義
│
└── types/                  # TypeScript型定義
```

### バックエンド

```
backend/
├── app/
│   ├── api/v1/             # APIルーター
│   │   ├── reviews.py      # レビューAPI
│   │   ├── users.py        # ユーザーAPI
│   │   └── sessions.py     # セッションAPI
│   ├── core/               # コア機能
│   │   ├── config.py       # 設定管理
│   │   ├── database.py     # DB接続
│   │   ├── security.py     # 認証・暗号化
│   │   └── validators.py   # 入力検証
│   ├── models/             # DBモデル
│   │   ├── user.py
│   │   ├── chat_session.py
│   │   └── message.py
│   ├── services/           # ビジネスロジック
│   │   ├── review_service.py
│   │   ├── kms_service.py  # KMS暗号化
│   │   └── openai_service.py
│   └── main.py             # エントリーポイント
│
├── alembic/                # DBマイグレーション
│   ├── versions/           # マイグレーションファイル
│   └── alembic.ini         # 設定
│
├── tests/                  # テスト
├── requirements.txt        # 依存関係
└── Dockerfile             # コンテナ設定
```

---

## 🎨 フロントエンド開発

### 重要な実装パターン

#### 1. Server/Client Component分離
```typescript
// app/new/page.tsx (Server Component)
export default async function NewPage() {
  const session = await getServerSession(authOptions);
  const user = await getUser(session?.user?.id);

  return (
    <NewPageClient
      session={session}
      hasApiKey={!!user?.openai_api_key_encrypted}
    />
  );
}

// app/new/NewPageClient.tsx (Client Component)
'use client';
export default function NewPageClient({ session, hasApiKey }) {
  const [code, setCode] = useState('');
  const maxLength = session ? 20000 : 1000;
  // クライアントサイドロジック
}
```

#### 2. バックエンドプロキシパターン
```typescript
// app/api/backend-proxy/[...path]/route.ts
export async function POST(request: Request, { params }: { params: { path: string[] } }) {
  const session = await getServerSession(authOptions);

  // 認証チェック
  if (!session && !isGuestAllowedPath(params.path)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // バックエンドへのプロキシ
  const backendUrl = `${process.env.BACKEND_URL}/api/v1/${params.path.join('/')}`;
  const response = await fetch(backendUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': session ? `Bearer ${session.accessToken}` : '',
    },
    body: JSON.stringify(await request.json()),
  });

  return response;
}
```

#### 3. Monaco Editor統合
```typescript
// components/features/shared/CodeEditor.tsx
import Editor from '@monaco-editor/react';

export function CodeEditor({ value, onChange, language }) {
  return (
    <Editor
      height="400px"
      language={language}
      value={value}
      onChange={onChange}
      theme="vs-dark"
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        wordWrap: 'on',
      }}
    />
  );
}
```

---

## 🔧 バックエンド開発

### FastAPI基本構成

```python
# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.core.config import settings
from app.core.rate_limiter import limiter
from app.api.v1 import api_router

app = FastAPI(
    title="AI Code Reviewer API",
    version="1.0.0"
)

# レート制限
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS設定
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# APIルーター
app.include_router(api_router, prefix="/api/v1")

@app.get("/health")
async def health_check():
    return {"status": "healthy"}
```

### 設定管理

```python
# app/core/config.py
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # 環境
    ENVIRONMENT: str = "development"

    # セキュリティ
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 10080  # 7日

    # データベース
    DATABASE_URL: str

    # Google Cloud（本番環境）
    GCP_PROJECT_ID: str = ""
    GCP_KMS_KEYRING: str = "api-keys"
    GCP_KMS_KEY: str = "openai-api-key"

    # CORS
    ALLOWED_ORIGINS: list = ["http://localhost:3000"]

    class Config:
        env_file = ".env"

settings = Settings()
```

### レビューサービス

```python
# app/services/review_service.py
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.models.message import Message
from app.services.kms_service import KMSService
from app.services.openai_service import OpenAIService

class ReviewService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.kms_service = KMSService() if settings.ENVIRONMENT == "production" else None

    async def execute_review(
        self,
        code: str,
        model_name: str,
        review_perspective: str,
        user: Optional[User],
        language: Optional[str] = None
    ) -> Dict[str, Any]:

        # レビュー観点に応じたプロンプト生成
        prompt = self._build_prompt(code, review_perspective, language)

        if model_name == "TinySwallow-1.5B":
            # フロントエンドで処理
            return {
                "prompt": prompt,
                "model_name": model_name,
                "tokens_used": 0
            }

        elif model_name == "GPT-4o":
            # APIキー復号化（本番環境）
            if self.kms_service and user.openai_api_key_encrypted:
                api_key = await self.kms_service.decrypt(
                    user.openai_api_key_encrypted
                )
            else:
                # ローカル環境（平文）
                api_key = user.openai_api_key_encrypted

            # OpenAI API呼び出し
            openai_service = OpenAIService(api_key)
            result = await openai_service.generate_review(prompt)

            # メッセージ保存
            if user:
                await self._save_message(
                    user, code, result["content"],
                    model_name, review_perspective, language
                )

            return result
```

---

## 💾 データベース開発

### Alembicマイグレーション

```bash
# 初期設定
alembic init alembic

# マイグレーション作成
alembic revision --autogenerate -m "Add users table"

# マイグレーション適用
alembic upgrade head

# ロールバック
alembic downgrade -1
```

### モデル定義

```python
# app/models/user.py
from sqlalchemy import Column, String, Text, DateTime
from sqlalchemy.dialects.postgresql import UUID
import uuid

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False)
    name = Column(String(255))
    image = Column(Text)
    openai_api_key_encrypted = Column(Text)  # 暗号化APIキー
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    deleted_at = Column(DateTime, nullable=True)  # ソフトデリート

    # リレーション
    chat_sessions = relationship("ChatSession", back_populates="user", cascade="all, delete-orphan")
```

---

## 🛡️ セキュリティ実装

### 1. 入力検証

```python
# app/core/validators.py
from pydantic import BaseModel, Field, validator
import re

class CodeReviewRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=20000)
    model_name: str = Field(..., pattern="^(TinySwallow-1.5B|GPT-4o)$")
    review_perspective: str
    language: str = Field(None, pattern="^(python|javascript|typescript|java|go|rust)$")

    @validator('code')
    def sanitize_code(cls, v):
        # 制御文字を除去
        return re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', v)
```

### 2. レート制限

```python
# app/core/rate_limiter.py
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"]
)

# 使用例
@router.post("/review")
@limiter.limit("10 per minute")
async def create_review(request: CodeReviewRequest):
    pass
```

### 3. JWT認証

```python
# app/core/security.py
from datetime import datetime, timedelta
from jose import jwt, JWTError

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm="HS256")

def verify_token(token: str):
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        return payload
    except JWTError:
        return None
```

### 4. KMS暗号化（本番環境）

```python
# app/services/kms_service.py
from google.cloud import kms
import base64

class KMSService:
    def __init__(self):
        self.client = kms.KeyManagementServiceClient()
        self.key_name = self.client.crypto_key_path(
            settings.GCP_PROJECT_ID,
            "global",
            settings.GCP_KMS_KEYRING,
            settings.GCP_KMS_KEY
        )

    async def encrypt(self, plaintext: str) -> str:
        response = self.client.encrypt(
            request={
                "name": self.key_name,
                "plaintext": plaintext.encode()
            }
        )
        return base64.b64encode(response.ciphertext).decode()

    async def decrypt(self, ciphertext: str) -> str:
        response = self.client.decrypt(
            request={
                "name": self.key_name,
                "ciphertext": base64.b64decode(ciphertext)
            }
        )
        return response.plaintext.decode()
```

---

## 🏗 インフラストラクチャ

### Docker構成（ローカル開発）

```yaml
# docker-compose.yml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: codereviewer
      POSTGRES_PASSWORD: localpassword
      POSTGRES_DB: codereviewer_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql+asyncpg://codereviewer:localpassword@db:5432/codereviewer_db
    ports:
      - "8000:8000"
    depends_on:
      - db
    command: uvicorn app.main:app --reload --host 0.0.0.0

volumes:
  postgres_data:
```

### Terraform構成（GCP）

```hcl
# infrastructure/terraform/main.tf
terraform {
  required_version = ">= 1.5.0"
  backend "gcs" {
    bucket = "codereviewer-terraform-state"
    prefix = "prod"
  }
}

# Cloud SQL
resource "google_sql_database_instance" "main" {
  name             = "codereviewer-db"
  database_version = "POSTGRES_15"
  region           = "asia-northeast1"

  settings {
    tier = "db-f1-micro"  # MVP最小構成

    backup_configuration {
      enabled = true
      start_time = "03:00"
    }
  }
}

# Cloud KMS
resource "google_kms_key_ring" "api_keys" {
  name     = "api-keys"
  location = "global"
}

resource "google_kms_crypto_key" "openai_api_key" {
  name     = "openai-api-key"
  key_ring = google_kms_key_ring.api_keys.id

  rotation_period = "2592000s"  # 30日
}

# Cloud Run
resource "google_cloud_run_service" "backend" {
  name     = "codereviewer-backend"
  location = "asia-northeast1"

  template {
    spec {
      containers {
        image = "gcr.io/${var.project_id}/codereviewer-backend"

        env {
          name = "DATABASE_URL"
          value_from {
            secret_key_ref {
              name = google_secret_manager_secret.db_url.secret_id
              key  = "latest"
            }
          }
        }
      }
    }
  }
}
```

---

## 🚀 開発コマンド

### 環境起動

```bash
# PostgreSQL起動
docker-compose up -d

# バックエンド起動
cd backend
source venv/bin/activate  # Linux/Mac
# venv\Scripts\activate  # Windows
uvicorn app.main:app --reload

# フロントエンド起動
cd frontend
npm run dev
```

### よく使うコマンド

```bash
# コードフォーマット
npm run format          # Biome (JS/TS)
ruff format .           # Ruff (Python)

# テスト実行
npm run test:e2e:smoke  # Playwright
pytest                  # バックエンド
pytest --cov=app        # カバレッジ付き

# マイグレーション
alembic upgrade head    # 適用
alembic downgrade -1    # ロールバック
alembic history         # 履歴確認

# 型チェック
npx tsc --noEmit        # TypeScript
mypy app                # Python

# デプロイ（本番）
gcloud run deploy       # Cloud Run
terraform apply         # インフラ適用
```

---

## 📚 関連ドキュメント

詳細な仕様は以下を参照：

- [機能仕様書](feature-spec.md) - 機能要件詳細
- [データベース仕様書](database-spec.md) - スキーマ定義
- [セキュリティ仕様書](security-spec.md) - セキュリティ要件
- [デザイン仕様書](design-spec.md) - UI/UXガイドライン
- [処理フロー仕様書](processing-flow-spec.md) - データフロー
- [インフラ仕様書](infra-spec.md) - GCP構成詳細

---

## ⚠️ 重要な注意事項

### 1. 環境別の設定

| 項目 | ローカル開発 | 本番環境 |
|-----|------------|---------|
| **APIキー保存** | 平文 | KMS暗号化 |
| **データベース** | Docker PostgreSQL | Cloud SQL |
| **認証** | JWTのみ | JWT + Google OAuth |
| **レート制限** | 緩い | 厳格 |
| **ログレベル** | DEBUG | INFO |

### 2. セキュリティチェックリスト

- [ ] 入力検証（文字数、言語、モデル名）
- [ ] XSS対策（DOMPurify使用）
- [ ] CSRF対策（@edge-csrf/nextjs）
- [ ] SQLインジェクション対策（ORM使用）
- [ ] レート制限設定
- [ ] APIキー暗号化（本番環境）
- [ ] セキュリティヘッダー設定

### 3. 仕様書の整合性

常に以下を確認：
- モデル名: **TinySwallow-1.5B**, **GPT-4o**
- 文字数制限: ゲスト**1,000**文字, ログイン**20,000**文字
- ブレークポイント: xs:0, sm:480, md:768, lg:1024, xl:1280
- components/features/: **Phase 11でページ単位に再編成済み**