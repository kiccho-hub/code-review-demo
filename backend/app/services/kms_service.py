"""
Google Cloud KMSによるAPIキー暗号化・復号化サービス。
本番環境でのみ使用され、ローカル環境では平文で保存される。
"""

import base64
import logging
import os

logger = logging.getLogger(__name__)


class KMSService:
    """
    Google Cloud KMS暗号化・復号化サービス。

    環境変数ENVに応じて暗号化方式を切り替える：
    - local: 平文のまま保存（暗号化なし）
    - production: Google Cloud KMSで暗号化
    """

    def __init__(self):
        """KMSServiceを初期化する。"""
        self.env = os.getenv("ENV", "local")
        self.project_id = os.getenv("GCP_PROJECT_ID")
        self.location = os.getenv("KMS_LOCATION", "global")
        self.keyring = os.getenv("KMS_KEYRING", "code-review-keyring")
        self.key = os.getenv("KMS_KEY", "api-key-encryption-key")

        if self.env == "production":
            if not self.project_id:
                raise ValueError(
                    "ENV=production requires GCP_PROJECT_ID environment variable"
                )
            logger.info("KMSService initialized for production environment")
        else:
            logger.info("KMSService initialized for local environment (no encryption)")

    async def encrypt_api_key(self, plain_api_key: str) -> str:
        """
        OpenAI APIキーを暗号化する。

        Args:
            plain_api_key: 平文のAPIキー

        Returns:
            ローカル環境: 平文APIキー（暗号化なし）
            本番環境: 暗号化されたAPIキー（Base64エンコード）

        Raises:
            Exception: 暗号化エラー
        """
        if self.env == "local":
            # ローカル環境: 平文のまま返す
            logger.debug("Local environment: API key stored as plaintext")
            return plain_api_key

        # 本番環境: Google Cloud KMSで暗号化
        try:
            from google.cloud import kms  # type: ignore

            client = kms.KeyManagementServiceClient()  # type: ignore
            key_name = client.crypto_key_path(
                self.project_id, self.location, self.keyring, self.key
            )

            # 平文をバイト列に変換
            plaintext_bytes = plain_api_key.encode("utf-8")

            # KMSで暗号化
            encrypt_response = client.encrypt(
                request={"name": key_name, "plaintext": plaintext_bytes}
            )

            # 暗号文をBase64エンコードして返す
            ciphertext = base64.b64encode(encrypt_response.ciphertext).decode("utf-8")
            logger.info("API key encrypted successfully with KMS")
            return ciphertext

        except Exception as e:
            logger.error(f"KMS encryption error: {str(e)}")
            raise

    async def decrypt_api_key(self, encrypted_api_key: str) -> str | None:
        """
        暗号化されたOpenAI APIキーを復号化する。

        Args:
            encrypted_api_key: 暗号化されたAPIキー（ローカル: 平文、本番: Base64暗号文）

        Returns:
            復号化された平文APIキー

        Raises:
            Exception: 復号化エラー
        """
        if not encrypted_api_key:
            return None

        if self.env == "local":
            # ローカル環境: 平文のまま返す
            logger.debug("Local environment: API key used as plaintext")
            return encrypted_api_key

        # 本番環境: Google Cloud KMSで復号化
        try:
            from google.cloud import kms  # type: ignore

            client = kms.KeyManagementServiceClient()  # type: ignore
            key_name = client.crypto_key_path(
                self.project_id, self.location, self.keyring, self.key
            )

            # Base64デコードして暗号文を取得
            ciphertext = base64.b64decode(encrypted_api_key.encode("utf-8"))

            # KMSで復号化
            decrypt_response = client.decrypt(
                request={"name": key_name, "ciphertext": ciphertext}
            )

            # 平文を文字列に変換して返す
            plaintext = decrypt_response.plaintext.decode("utf-8")
            logger.info("API key decrypted successfully with KMS")
            return plaintext

        except Exception as e:
            logger.error(f"KMS decryption error: {str(e)}")
            raise


# シングルトンインスタンス
kms_service = KMSService()
