"""
Configuration settings for the application.
Loads settings from environment variables and .env file.
"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    DATABASE_URL: str = (
        "postgresql+asyncpg://codereviewer:localpassword@localhost:5432/codereviewer_db"
    )
    APP_NAME: str = "Code Review Demo"
    DEBUG: bool = True
    NEXTAUTH_SECRET: str = "dev-secret-key-change-in-production"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
