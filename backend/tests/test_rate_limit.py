"""
レート制限のテスト

このテストモジュールでは、API エンドポイントのレート制限機能をテストします。
slowapi による IP ベースのレート制限（10リクエスト/分）が正しく動作することを検証します。
"""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


@pytest.mark.asyncio
async def test_rate_limit_exceeded(
    client: AsyncClient,
    test_user: User,
    auth_bearer_headers: dict,
    db_session: AsyncSession,
):
    """
    レート制限超過時のテスト。

    /api/v1/reviews/stream エンドポイントに対して10リクエスト/分の制限が適用されることを検証します。
    11番目のリクエストで429エラーが返され、エラーレスポンス形式が正しいことを確認します。
    """
    # テストユーザーにAPIキーを設定（必須）
    test_user.openai_api_key_encrypted = "sk-test-key-12345678901234567890"
    db_session.add(test_user)
    await db_session.commit()

    # レビューリクエストのペイロード
    payload = {
        "mode": "review",
        "code": "def hello(): return 'world'",
        "language": "python",
        "perspective": "overall",
    }

    # 10リクエストまでは成功（または400エラーでも制限超過ではない）
    for i in range(10):
        response = await client.post(
            "/api/v1/reviews/stream", json=payload, headers=auth_bearer_headers
        )
        # レート制限エラー以外のステータスコード（200, 400など）を許可
        assert response.status_code != 429, f"Request {i+1} should not be rate limited"

    # 11番目のリクエストでレート制限エラー
    response = await client.post(
        "/api/v1/reviews/stream", json=payload, headers=auth_bearer_headers
    )
    assert response.status_code == 429

    # エラーレスポンスの検証
    data = response.json()
    assert "error" in data
    assert data["error"]["type"] == "RATE_LIMIT_ERROR"
    assert "リクエスト制限に達しました" in data["error"]["message"]
    assert "retry_after" in data["error"]
