"""remove_openai_api_key_column

Revision ID: d5a3b2c8f123
Revises: cca2cd39f645
Create Date: 2025-10-15 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "d5a3b2c8f123"
down_revision: Union[str, None] = "cca2cd39f645"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    openai_api_key カラムを削除し、openai_api_key_encrypted に統一する。

    統一アプローチ:
    - ローカル環境（MVP）: openai_api_key_encrypted に平文で保存
    - 本番環境: openai_api_key_encrypted に Google Cloud KMS で暗号化して保存

    このマイグレーションにより、すべての環境で単一のカラム名を使用できる。
    """
    # 既存のデータを openai_api_key から openai_api_key_encrypted に移行
    # （まだデータがない場合はスキップ）
    op.execute(
        """
        UPDATE users
        SET openai_api_key_encrypted = openai_api_key
        WHERE openai_api_key IS NOT NULL
          AND openai_api_key_encrypted IS NULL
        """
    )

    # openai_api_key カラムを削除
    op.drop_column("users", "openai_api_key")


def downgrade() -> None:
    """
    openai_api_key カラムを再度追加してロールバック。
    """
    # openai_api_key カラムを再追加
    op.add_column(
        "users",
        sa.Column("openai_api_key", sa.Text(), nullable=True),
    )

    # データを openai_api_key_encrypted から openai_api_key に戻す
    op.execute(
        """
        UPDATE users
        SET openai_api_key = openai_api_key_encrypted
        WHERE openai_api_key_encrypted IS NOT NULL
        """
    )
