"""
暗号化サービスFactory

環境変数（ENVIRONMENT）に応じて適切な暗号化サービスを返します。
- development: PlaintextEncryptionService（暗号化なし）
- production: KMSEncryptionService（KMS暗号化）
"""
from app.core.config import settings
from app.services.kms_service import (
    EncryptionService,
    KMSEncryptionService,
    PlaintextEncryptionService,
)


class EncryptionFactory:
    """暗号化サービスのFactory"""

    @staticmethod
    def get_encryption_service() -> EncryptionService:
        """
        環境に応じた暗号化サービスを返す

        Returns:
            EncryptionService: 本番環境ならKMS、ローカルなら平文
        """
        if settings.ENVIRONMENT == "production":
            return KMSEncryptionService()
        else:
            return PlaintextEncryptionService()
