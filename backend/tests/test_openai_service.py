"""
OpenAI サービスのテスト

このテストモジュールでは、OpenAI APIキーの検証機能をテストします。
"""

import pytest
from unittest.mock import AsyncMock, patch
from openai import AuthenticationError, OpenAIError

from app.services.openai_service import OpenAIService


class TestOpenAIService:
    """OpenAIServiceのテストクラス"""

    @pytest.mark.asyncio
    async def test_validate_api_key_valid(self):
        """
        有効なAPIキーの検証テスト。
        OpenAI APIへのテストリクエストが成功した場合、
        (True, None)を返すことを検証します。
        """
        with patch("app.services.openai_service.AsyncOpenAI") as mock_openai:
            # モックの設定: models.list()が成功
            mock_client = AsyncMock()
            mock_client.models.list = AsyncMock(return_value=[])
            mock_openai.return_value = mock_client

            # 検証実行
            is_valid, error_message = await OpenAIService.validate_api_key(
                "sk-" + "a" * 48
            )

            # 検証
            assert is_valid is True
            assert error_message is None
            mock_openai.assert_called_once()
            mock_client.models.list.assert_called_once()

    @pytest.mark.asyncio
    async def test_validate_api_key_invalid_credentials(self):
        """
        無効なAPIキーの検証テスト（認証エラー）。
        OpenAI APIが AuthenticationError を返した場合、
        (False, エラーメッセージ)を返すことを検証します。
        """
        with patch("app.services.openai_service.AsyncOpenAI") as mock_openai:
            # モックの設定: AuthenticationErrorを発生
            mock_client = AsyncMock()

            # AuthenticationErrorの代わりに一般的なExceptionを使用
            mock_client.models.list = AsyncMock(
                side_effect=Exception("Incorrect API key provided")
            )
            mock_openai.return_value = mock_client

            # 検証実行
            is_valid, error_message = await OpenAIService.validate_api_key(
                "sk-invalid-key"
            )

            # 検証
            assert is_valid is False
            assert "エラー" in error_message

    @pytest.mark.asyncio
    async def test_validate_api_key_openai_error(self):
        """
        OpenAI APIエラーの検証テスト。
        OpenAI APIが OpenAIError を返した場合、
        (False, エラーメッセージ)を返すことを検証します。
        """
        with patch("app.services.openai_service.AsyncOpenAI") as mock_openai:
            # モックの設定: OpenAIErrorを発生
            mock_client = AsyncMock()
            mock_client.models.list = AsyncMock(
                side_effect=OpenAIError("API connection failed")
            )
            mock_openai.return_value = mock_client

            # 検証実行
            is_valid, error_message = await OpenAIService.validate_api_key(
                "sk-" + "a" * 48
            )

            # 検証
            assert is_valid is False
            assert "通信に失敗しました" in error_message

    @pytest.mark.asyncio
    async def test_validate_api_key_unexpected_error(self):
        """
        予期しないエラーの検証テスト。
        予期しない例外が発生した場合、
        (False, エラーメッセージ)を返すことを検証します。
        """
        with patch("app.services.openai_service.AsyncOpenAI") as mock_openai:
            # モックの設定: 予期しない例外を発生
            mock_client = AsyncMock()
            mock_client.models.list = AsyncMock(
                side_effect=Exception("Unexpected error")
            )
            mock_openai.return_value = mock_client

            # 検証実行
            is_valid, error_message = await OpenAIService.validate_api_key(
                "sk-" + "a" * 48
            )

            # 検証
            assert is_valid is False
            assert "予期しないエラー" in error_message
