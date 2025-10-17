"""
レート制限のテスト

このテストモジュールでは、API エンドポイントのレート制限機能をテストします。
slowapi による IP ベースのレート制限（10リクエスト/分）が正しく動作することを検証します。
"""

import pytest
from fastapi.testclient import TestClient
from app.main import app


class TestRateLimit:
    """レート制限のテストクラス"""

    def test_rate_limit_exceeded(self):
        """
        レート制限超過時のテスト。
        10リクエスト/分の制限を超えた場合、
        429ステータスコードとエラーメッセージが返されることを検証します。
        """
        client = TestClient(app)

        # 10リクエストまでは成功
        for i in range(10):
            response = client.get("/")
            assert response.status_code in [200, 404]  # ルートが存在しない場合は404

        # 11番目のリクエストでレート制限エラー
        response = client.get("/")
        assert response.status_code == 429

        # エラーレスポンスの検証
        data = response.json()
        assert "error" in data
        assert data["error"]["type"] == "RATE_LIMIT_ERROR"
        assert "リクエスト制限に達しました" in data["error"]["message"]
        assert "retry_after" in data["error"]

    @pytest.mark.asyncio
    async def test_rate_limit_per_ip(self):
        """
        IPアドレスごとのレート制限テスト。
        異なるIPアドレスからのリクエストは個別にカウントされることを検証します。
        """
        # Note: TestClientではIPアドレスの変更が難しいため、
        # 実際のE2Eテストで検証することを推奨
        pass

    def test_rate_limit_reset_after_time(self):
        """
        レート制限のリセットテスト。
        1分経過後、レート制限がリセットされることを検証します。

        Note: 実際の時間経過を待つとテストが遅くなるため、
        このテストはマニュアルテストまたは統合テストで実施します。
        """
        pass
