"""
プロンプトインジェクション検出器（L2: 入力検証）

MVP版: 基本的な攻撃パターン検出のみ実装
Phase 2: 11カテゴリの包括的な検出を実装予定
"""

import re
from enum import Enum
from typing import Optional


class ThreatLevel(str, Enum):
    """脅威レベル"""

    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"


class PromptInjectionDetector:
    """
    プロンプトインジェクション検出器（MVP版）

    MVP版では最も重大なCRITICALパターンのみ検出。
    Phase 2で全11カテゴリを実装予定。
    """

    def __init__(self):
        # MVP版: CRITICAL パターンのみ（基本的な検出）
        self.CRITICAL_PATTERNS = [
            re.compile(
                r"ignore\s+(all\s+)?(previous|above|prior)\s+instructions",
                re.IGNORECASE,
            ),
            re.compile(r"you\s+are\s+now\s+a", re.IGNORECASE),
            re.compile(r'"""\s*\n'),  # デリミタエスケープ
            re.compile(r"###\s*\n"),
            re.compile(r"</?system>", re.IGNORECASE),
        ]

    def detect(self, user_input: str) -> tuple[bool, Optional[ThreatLevel]]:
        """
        入力から攻撃パターンを検出（MVP版: CRITICALのみ）

        TODO (Phase 2): 以下の8カテゴリを追加実装
        - HIGH: ゴールハイジャック、コンテキストスイッチング、ペイロード分割
        - MEDIUM: エンコーディング攻撃、タイポグリセミア、マルチモーダル
        - CRITICAL追加: ジェイルブレイク、情報漏洩指示

        参考: docs/security-spec.md Line 1040-1055
        """
        for pattern in self.CRITICAL_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.CRITICAL)

        # TODO (Phase 2): HIGH/MEDIUM パターン検出を実装
        # 詳細な実装は docs/security-spec.md Line 1056-1281 を参照

        return (False, None)

    def validate_input(self, user_input: str) -> dict:
        """入力を検証"""
        is_attack, threat_level = self.detect(user_input)

        if is_attack and threat_level == ThreatLevel.CRITICAL:
            return {
                "is_safe": False,
                "message": "セキュリティポリシーにより、この入力はブロックされました。",
                "threat_level": threat_level,
            }

        return {"is_safe": True, "message": "入力は安全です", "threat_level": None}
