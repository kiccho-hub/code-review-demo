"""APIキー管理のスキーマ定義"""

from pydantic import BaseModel, Field


class ApiKeyRegisterRequest(BaseModel):
    """APIキー登録リクエスト"""

    api_key: str = Field(..., min_length=20, description="OpenAI APIキー")


class ApiKeyUpdateRequest(BaseModel):
    """APIキー更新リクエスト"""

    api_key: str = Field(..., min_length=20, description="OpenAI APIキー")


class ApiKeyStatusResponse(BaseModel):
    """APIキー登録状態レスポンス"""

    is_registered: bool = Field(..., description="APIキー登録済みか")
    masked_key: str | None = Field(
        None, description="マスク済みAPIキー（登録済みの場合）"
    )


class ApiKeyValidationResponse(BaseModel):
    """APIキー検証結果レスポンス"""

    is_valid: bool = Field(..., description="APIキーが有効か")
    error: str | None = Field(None, description="エラーメッセージ（無効な場合）")
