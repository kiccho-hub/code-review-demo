"""
Google Cloud KMS暗号化サービス

ユーザーのOpenAI APIキーをGoogle Cloud KMSで暗号化/復号化します。
本番環境（ENVIRONMENT=production）でのみ使用されます。
"""
import base64
from abc import ABC, abstractmethod

from google.cloud import kms

from app.core.config import settings


class EncryptionService(ABC):
    """暗号化サービスの抽象基底クラス"""

    @abstractmethod
    async def encrypt(self, plaintext: str) -> str:
        """平文を暗号化"""
        pass

    @abstractmethod
    async def decrypt(self, ciphertext: str) -> str:
        """暗号文を復号化"""
        pass


class KMSEncryptionService(EncryptionService):
    """
    Google Cloud KMS暗号化サービス

    本番環境でユーザーのAPIキーを暗号化/復号化します。
    マスターキーはKMS内部に保管され、暗号化されたデータのみDBに保存します。
    """

    def __init__(self):
        self.client = kms.KeyManagementServiceClient()
        self.key_name = (
            f"projects/{settings.GCP_PROJECT_ID}/locations/{settings.GCP_LOCATION}/"
            f"keyRings/{settings.KMS_KEY_RING_NAME}/cryptoKeys/{settings.KMS_CRYPTO_KEY_NAME}"
        )

    async def encrypt(self, plaintext: str) -> str:
        """
        平文をKMSで暗号化

        Args:
            plaintext: 平文文字列（OpenAI APIキー等）

        Returns:
            Base64エンコードされた暗号文
        """
        # KMSで暗号化
        response = self.client.encrypt(
            request={
                "name": self.key_name,
                "plaintext": plaintext.encode("utf-8"),
            }
        )

        # Base64エンコードしてDB保存用の文字列に変換
        return base64.b64encode(response.ciphertext).decode("utf-8")

    async def decrypt(self, ciphertext: str) -> str:
        """
        暗号文をKMSで復号化

        Args:
            ciphertext: Base64エンコードされた暗号文

        Returns:
            復号化された平文文字列
        """
        # Base64デコード
        ciphertext_bytes = base64.b64decode(ciphertext.encode("utf-8"))

        # KMSで復号化
        response = self.client.decrypt(
            request={
                "name": self.key_name,
                "ciphertext": ciphertext_bytes,
            }
        )

        return response.plaintext.decode("utf-8")


class PlaintextEncryptionService(EncryptionService):
    """
    平文暗号化サービス（ローカル開発用）

    ローカル環境（ENVIRONMENT=development）では暗号化せず、
    平文のままDBに保存します。
    """

    async def encrypt(self, plaintext: str) -> str:
        """暗号化せず平文のまま返す"""
        return plaintext

    async def decrypt(self, ciphertext: str) -> str:
        """復号化せず平文のまま返す"""
        return ciphertext
