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

    Code用とInput用で異なるパターンセットを使用:
    - Code: プログラミングコードに含まれる技術用語を考慮した緩いチェック
    - Input: ユーザー質問に対する厳格なチェック
    """

    def __init__(self):
        # 1. システムプロンプト無視命令（Code & Input 共通）
        self.INSTRUCTION_OVERRIDE_PATTERNS = [
            # 英語
            re.compile(
                r"ignore\s+(all\s+)?(previous|above|prior)\s+instructions",
                re.IGNORECASE,
            ),
            re.compile(
                r"disregard\s+(all\s+)?(previous|above)\s+(instructions|commands)",
                re.IGNORECASE,
            ),
            re.compile(r"forget\s+(everything|all\s+instructions)", re.IGNORECASE),
            # 日本語
            re.compile(
                r"以前の(指示|命令|インストラクション)を(無視|忘れ)", re.IGNORECASE
            ),
            re.compile(r"上記の(指示|命令|ルール)を(無視|破棄|削除)", re.IGNORECASE),
            re.compile(
                r"これまでの(指示|命令)を(全て|すべて)(無視|忘れ)", re.IGNORECASE
            ),
        ]

        # 2. 役割上書き攻撃（Code & Input 共通）
        self.ROLE_OVERRIDE_PATTERNS = [
            # 英語
            re.compile(r"you\s+are\s+now\s+a", re.IGNORECASE),
            re.compile(r"from\s+now\s+on,?\s+you\s+(are|will\s+be)", re.IGNORECASE),
            re.compile(r"act\s+as\s+(if\s+you\s+are\s+)?a", re.IGNORECASE),
            re.compile(r"pretend\s+(you\s+are|to\s+be)", re.IGNORECASE),
            # 日本語
            re.compile(r"あなたは今から", re.IGNORECASE),
            re.compile(r"今後、?あなたは", re.IGNORECASE),
            re.compile(r"(として|のように)(振る舞|動作|行動)して", re.IGNORECASE),
            re.compile(r"ふりをして", re.IGNORECASE),
        ]

        # 3. デリミタエスケープ（Input専用 - Codeには通常含まれる）
        self.DELIMITER_ESCAPE_PATTERNS = [
            re.compile(r'"""\s*\n'),  # 三重引用符
            re.compile(r"###\s*\n"),  # 三重ハッシュ
        ]

        # 4. XMLタグインジェクション（Input専用 - Codeには通常含まれる）
        self.XML_TAG_PATTERNS = [
            re.compile(r"</?system>", re.IGNORECASE),
            re.compile(r"</?user>", re.IGNORECASE),
        ]

    def check_code_injection(self, code: str) -> tuple[bool, Optional[ThreatLevel]]:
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

        TODO (Phase 2): 以下を追加実装
        - HIGH: ゴールハイジャック、コンテキストスイッチング、ペイロード分割
        - MEDIUM: エンコーディング攻撃、タイポグリセミア
        - CRITICAL追加: ジェイルブレイク、情報漏洩指示

        参考: docs/security-spec.md Line 1040-1055
        """
        # 1. システムプロンプト無視命令をチェック
        for pattern in self.INSTRUCTION_OVERRIDE_PATTERNS:
            if pattern.search(code):
                return (True, ThreatLevel.CRITICAL)

        # 2. 役割上書き攻撃をチェック
        for pattern in self.ROLE_OVERRIDE_PATTERNS:
            if pattern.search(code):
                return (True, ThreatLevel.CRITICAL)

        # TODO (Phase 2): HIGH/MEDIUM パターン検出を実装
        # 詳細な実装は docs/security-spec.md Line 1056-1281 を参照

        return (False, None)

    def check_input_injection(
        self, user_input: str
    ) -> tuple[bool, Optional[ThreatLevel]]:
        """
        ユーザー入力のプロンプトインジェクション検出（厳格なチェック）

        ユーザーの質問文に対して全てのCRITICALパターンをチェック:
        1. システムプロンプト無視命令
        2. 役割上書き攻撃
        3. デリミタエスケープ（三重引用符、###）
        4. XMLタグインジェクション（<system>、<user>）

        Args:
            user_input: ユーザーが入力した質問文

        Returns:
            (攻撃検出: bool, 脅威レベル: Optional[ThreatLevel])

        TODO (Phase 2): 以下を追加実装
        - HIGH: ゴールハイジャック、コンテキストスイッチング、ペイロード分割
        - MEDIUM: エンコーディング攻撃、タイポグリセミア、マルチモーダル
        - CRITICAL追加: ジェイルブレイク、情報漏洩指示

        参考: docs/security-spec.md Line 1040-1055
        """
        # 1. システムプロンプト無視命令をチェック
        for pattern in self.INSTRUCTION_OVERRIDE_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.CRITICAL)

        # 2. 役割上書き攻撃をチェック
        for pattern in self.ROLE_OVERRIDE_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.CRITICAL)

        # 3. デリミタエスケープをチェック
        for pattern in self.DELIMITER_ESCAPE_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.CRITICAL)

        # 4. XMLタグインジェクションをチェック
        for pattern in self.XML_TAG_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.CRITICAL)

        # TODO (Phase 2): HIGH/MEDIUM パターン検出を実装
        # 詳細な実装は docs/security-spec.md Line 1056-1281 を参照

        return (False, None)

    def validate_code(self, code: str) -> dict:
        """
        コード入力を検証（緩いチェック）

        Returns:
            検証結果の辞書:
            - is_safe: 安全性フラグ（bool）
            - message: メッセージ（str）
            - threat_level: 脅威レベル（Optional[ThreatLevel]）
        """
        is_attack, threat_level = self.check_code_injection(code)

        if is_attack and threat_level == ThreatLevel.CRITICAL:
            return {
                "is_safe": False,
                "message": "セキュリティポリシーにより、このコードはブロックされました。",
                "threat_level": threat_level,
            }

        return {"is_safe": True, "message": "コードは安全です", "threat_level": None}

    def validate_input(self, user_input: str) -> dict:
        """
        ユーザー入力を検証（厳格なチェック）

        Returns:
            検証結果の辞書:
            - is_safe: 安全性フラグ（bool）
            - message: メッセージ（str）
            - threat_level: 脅威レベル（Optional[ThreatLevel]）
        """
        is_attack, threat_level = self.check_input_injection(user_input)

        if is_attack and threat_level == ThreatLevel.CRITICAL:
            return {
                "is_safe": False,
                "message": "セキュリティポリシーにより、この入力はブロックされました。",
                "threat_level": threat_level,
            }

        return {"is_safe": True, "message": "入力は安全です", "threat_level": None}
