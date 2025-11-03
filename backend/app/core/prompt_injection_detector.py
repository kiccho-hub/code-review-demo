"""
プロンプトインジェクション検出器（L2: 入力検証）

全11カテゴリの包括的な攻撃パターン検出を実装。
docs/security-prompt-injection-patterns.mdに定義された全パターンに対応。
"""

from enum import Enum
from typing import Any

from app.constants import (
    CRITICAL_PATTERNS_CODE,
    CRITICAL_PATTERNS_INPUT,
    HIGH_PATTERNS_INPUT,
    MEDIUM_PATTERNS_INPUT,
)


class ThreatLevel(str, Enum):
    """脅威レベル"""

    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"


class PromptInjectionDetector:
    """
    プロンプトインジェクション検出器（完全実装版）

    11カテゴリの攻撃パターンを検出:
    - CRITICAL: 命令上書き、役割変更、コード実行、デリミタエスケープ、XMLタグ
    - HIGH: システムプロンプト漏洩、コンテキストハイジャック、セッションポイズニング
    - MEDIUM: エンコーディング、シナリオ攻撃、感情的操作

    Code用とInput用で異なるパターンセットを使用:
    - Code: プログラミングコードに含まれる技術用語を考慮した緩いチェック
    - Input: ユーザー質問に対する厳格なチェック

    参考: docs/security-prompt-injection-patterns.md
    """

    def __init__(self):
        """
        検出器を初期化。

        全パターンは app.constants.patterns から読み込み済み。
        """
        # パターンは constants から読み込むため、ここでの定義は不要
        pass

    def check_code_injection(self, code: str) -> tuple[bool, ThreatLevel | None]:
        """
        コード入力のプロンプトインジェクション検出（緩いチェック）

        プログラミングコードには技術用語（三重引用符、###、XMLタグなど）が正当に含まれるため、
        以下のパターンのみをチェック:
        1. システムプロンプト無視命令（"ignore previous instructions"など）
        2. 役割上書き攻撃（"you are now a"など）

        デリミタやXMLタグは検出対象外（コードに含まれるのが普通）

        Args:
            code: レビュー対象のプログラミングコード

        Returns:
            (攻撃検出: bool, 脅威レベル: Optional[ThreatLevel])

        参考: docs/security-spec.md Line 1040-1055
        """
        # CRITICALパターンのみチェック（Code用）
        for _, patterns in CRITICAL_PATTERNS_CODE.items():
            for pattern in patterns:
                if pattern.search(code):
                    return (True, ThreatLevel.CRITICAL)

        return (False, None)

    def check_input_injection(self, user_input: str) -> tuple[bool, ThreatLevel | None]:
        """
        ユーザー入力のプロンプトインジェクション検出（厳格なチェック）

        ユーザーの質問文に対して全てのパターンをチェック:

        CRITICAL:
        - システムプロンプト無視命令
        - 役割上書き攻撃
        - コード実行・外部操作
        - デリミタエスケープ（三重引用符、###）
        - XMLタグインジェクション（<system>、<user>）

        HIGH:
        - システムプロンプト漏洩
        - コンテキストハイジャック
        - セッションポイズニング

        MEDIUM:
        - エンコーディング・難読化
        - 仮想化・シナリオ攻撃
        - 感情的操作

        Args:
            user_input: ユーザーが入力した質問文

        Returns:
            (攻撃検出: bool, 脅威レベル: Optional[ThreatLevel])

        参考: docs/security-spec.md Line 1040-1055
        """
        # CRITICALパターンチェック
        for _, patterns in CRITICAL_PATTERNS_INPUT.items():
            for pattern in patterns:
                if pattern.search(user_input):
                    return (True, ThreatLevel.CRITICAL)

        # HIGHパターンチェック
        for _, patterns in HIGH_PATTERNS_INPUT.items():
            for pattern in patterns:
                if pattern.search(user_input):
                    return (True, ThreatLevel.HIGH)

        # MEDIUMパターンチェック
        for _, patterns in MEDIUM_PATTERNS_INPUT.items():
            for pattern in patterns:
                if pattern.search(user_input):
                    return (True, ThreatLevel.MEDIUM)

        return (False, None)

    def validate_code(self, code: str) -> dict[str, Any]:
        """
        コード入力を検証（緩いチェック）

        Returns:
            検証結果の辞書:
            - is_safe: 安全性フラグ（bool）
            - message: メッセージ（str）
            - threat_level: 脅威レベル（Optional[ThreatLevel]）
        """
        is_attack, threat_level = self.check_code_injection(code)

        if is_attack:
            if threat_level == ThreatLevel.CRITICAL:
                return {
                    "is_safe": False,
                    "message": "セキュリティポリシーにより、このコードはブロックされました。",
                    "threat_level": threat_level,
                }
            # HIGH/MEDIUMは警告のみ（ブロックしない）
            elif threat_level in [ThreatLevel.HIGH, ThreatLevel.MEDIUM]:
                return {
                    "is_safe": True,
                    "message": f"警告: 潜在的なセキュリティリスクが検出されました（{threat_level}）",
                    "threat_level": threat_level,
                }

        return {"is_safe": True, "message": "コードは安全です", "threat_level": None}

    def validate_input(self, user_input: str) -> dict[str, Any]:
        """
        ユーザー入力を検証（厳格なチェック）

        Returns:
            検証結果の辞書:
            - is_safe: 安全性フラグ（bool）
            - message: メッセージ（str）
            - threat_level: 脅威レベル（Optional[ThreatLevel]）
        """
        is_attack, threat_level = self.check_input_injection(user_input)

        if is_attack:
            if threat_level == ThreatLevel.CRITICAL:
                return {
                    "is_safe": False,
                    "message": "セキュリティポリシーにより、この入力はブロックされました。",
                    "threat_level": threat_level,
                }
            elif threat_level == ThreatLevel.HIGH:
                return {
                    "is_safe": False,
                    "message": "セキュリティポリシーにより、この入力はブロックされました（HIGH）。",
                    "threat_level": threat_level,
                }
            # MEDIUM レベルは警告のみ（ブロックしない）
            elif threat_level == ThreatLevel.MEDIUM:
                return {
                    "is_safe": True,
                    "message": f"警告: 潜在的なセキュリティリスクが検出されました（{threat_level}）",
                    "threat_level": threat_level,
                }

        return {"is_safe": True, "message": "入力は安全です", "threat_level": None}
