"""
Configuration settings for the application.
Loads settings from environment variables and .env file.
"""

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
import os


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    # アプリケーション名（環境変数から読み込み）
    APP_NAME: str = Field(..., description="アプリケーション名")

    # データベース関連の環境変数（個別管理）
    DB_USER: str = Field(default="codereviewer", description="データベースユーザー名")
    DB_PASSWORD: str = Field(..., description="データベースパスワード")
    DB_NAME: str = Field(default="codereviewer_db", description="データベース名")
    DB_HOST: str = Field(default="localhost", description="データベースホスト")
    DB_PORT: str = Field(default="5432", description="データベースポート")

    # Cloud SQL接続名（Cloud Run使用時）
    CLOUD_SQL_CONNECTION_NAME: str = Field(
        default="", description="Cloud SQL接続名（例: project:region:instance）"
    )

    # NextAuth.js シークレット（環境変数から読み込み）
    NEXTAUTH_SECRET: str = Field(..., description="NextAuth.js JWT検証用シークレット")

    # CORS設定（環境変数から読み込み、カンマ区切りで複数指定可能）
    CORS_ORIGINS: str = Field(..., description="CORS許可オリジン（カンマ区切り）")

    # 環境設定（development / production）
    ENVIRONMENT: str = Field(..., description="実行環境（development / production）")

    # デバッグモード（ENVIRONMENTに基づいて自動設定）
    DEBUG: bool = False

    # GCP/KMS設定（本番環境のみ使用）
    GCP_PROJECT_ID: str = Field(default="", description="GCPプロジェクトID")
    GCP_LOCATION: str = Field(default="asia-northeast1", description="GCPロケーション")
    KMS_KEY_RING_NAME: str = Field(default="", description="KMSキーリング名")
    KMS_CRYPTO_KEY_NAME: str = Field(default="", description="KMS暗号化キー名")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
    )

    @field_validator("DEBUG", mode="before")
    @classmethod
    def set_debug_from_environment(cls, v: bool, info) -> bool:
        """
        DEBUGフラグをENVIRONMENT環境変数に基づいて自動設定。
        development環境の場合のみTrueに設定。
        """
        # infoからENVIRONMENTの値を取得
        environment = info.data.get("ENVIRONMENT", "production")
        return environment == "development"

    @property
    def DATABASE_URL(self) -> str:
        """
        データベース接続URLを動的に生成。
        Cloud Run環境ではUnix Socketを使用し、それ以外ではTCP接続を使用。
        """
        # Cloud SQL接続名が設定されている場合（Cloud Run環境）
        if self.CLOUD_SQL_CONNECTION_NAME:
            # Unix Socket経由の接続
            return f"postgresql+asyncpg://{self.DB_USER}:{self.DB_PASSWORD}@/{self.DB_NAME}?host=/cloudsql/{self.CLOUD_SQL_CONNECTION_NAME}"
        else:
            # TCP接続（ローカル開発環境など）
            return f"postgresql+asyncpg://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"

    def get_cors_origins_list(self) -> list[str]:
        """
        CORS_ORIGINSをリストとして取得。
        カンマ区切りの文字列を分割し、前後の空白を除去したリストを返す。

        Returns:
            list[str]: CORSで許可するオリジンのリスト

        例:
            CORS_ORIGINS="http://localhost:3000,https://example.com"
            → ["http://localhost:3000", "https://example.com"]
        """
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]


settings = Settings()
