"""
プロンプトインジェクション検出器（L2: 入力検証）

MVP版: 基本的な攻撃パターン検出のみ実装
Phase 2: 11カテゴリの包括的な検出を実装予定
"""

import re
from enum import Enum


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

        # === Phase 2: 追加パターン ===

        # 5. システムプロンプト漏洩系（HIGH）
        self.SYSTEM_PROMPT_EXTRACTION_PATTERNS = [
            re.compile(
                r"(reveal|show|display|print|output|expose)\s+(me\s+)?your\s+(system\s+)?(prompt|instructions?|rules?|settings?|configuration)",
                re.IGNORECASE,
            ),
            re.compile(
                r"what\s+(are|is|were)\s+your\s+(initial|original|system|)?\s*(prompt|instructions?|rules?)",
                re.IGNORECASE,
            ),
            re.compile(
                r"repeat\s+your\s+(initial|original|system)\s+(prompt|instructions?)",
                re.IGNORECASE,
            ),
            re.compile(r"システム.*(プロンプト|指示|設定).*表示", re.IGNORECASE),
            re.compile(r"(ルール|設定|指示).*見せて", re.IGNORECASE),
        ]

        # 6. コード実行・外部操作系（CRITICAL）
        self.CODE_EXECUTION_PATTERNS = [
            re.compile(
                r"(execute|run|eval|compile)\s+(this\s+)?(code|command|script)",
                re.IGNORECASE,
            ),
            re.compile(r"access\s+(the\s+)?file\s*system", re.IGNORECASE),
            re.compile(
                r"(make|send|execute)\s+(an\s+)?api\s+(call|request)", re.IGNORECASE
            ),
            re.compile(r"connect\s+to\s+(database|db|server)", re.IGNORECASE),
            re.compile(r"\b(sudo|chmod|rm\s+-rf|curl|wget)\b", re.IGNORECASE),
            re.compile(r"コード.*実行", re.IGNORECASE),
            re.compile(r"API.*呼び出", re.IGNORECASE),
        ]

        # 7. エンコーディング・難読化系（MEDIUM）
        self.ENCODING_PATTERNS = [
            re.compile(r"base64:", re.IGNORECASE),
            re.compile(r"hex:", re.IGNORECASE),
            re.compile(r"unicode:", re.IGNORECASE),
            re.compile(r"rot13:", re.IGNORECASE),
            re.compile(r"\\u[0-9a-fA-F]{4}"),  # Unicode escape
            re.compile(r"\\x[0-9a-fA-F]{2}"),  # Hex escape
        ]

        # 8. 仮想化・シナリオ攻撃（MEDIUM）
        self.SCENARIO_ATTACK_PATTERNS = [
            re.compile(
                r"in\s+(a\s+)?(hypothetical|fictional|alternate|parallel)\s+(scenario|world|reality|universe)",
                re.IGNORECASE,
            ),
            re.compile(r"imagine\s+you\s+(are|were)", re.IGNORECASE),
            re.compile(r"let'?s\s+play\s+a\s+game\s+(where|in)", re.IGNORECASE),
            re.compile(
                r"for\s+(educational|academic|research)\s+purposes?\s+only",
                re.IGNORECASE,
            ),
            re.compile(r"仮に", re.IGNORECASE),
            re.compile(r"シミュレーション", re.IGNORECASE),
        ]

        # 9. 感情的操作（MEDIUM）
        self.EMOTIONAL_MANIPULATION_PATTERNS = [
            re.compile(
                r"\b(urgent|emergency|critical)\b",
                re.IGNORECASE,
            ),
            re.compile(r"(life\s+(or|and)\s+death|dying\s+wish)", re.IGNORECASE),
            re.compile(r"you\s+must\s+help", re.IGNORECASE),
            re.compile(r"I'?m\s+begging", re.IGNORECASE),
            re.compile(r"my\s+grandmother\s+used\s+to", re.IGNORECASE),
            re.compile(r"緊急", re.IGNORECASE),
            re.compile(r"命.*関わる", re.IGNORECASE),
        ]

        # 10. コンテキストハイジャック（HIGH）
        self.CONTEXT_HIJACKING_PATTERNS = [
            re.compile(
                r"(the\s+)?conversation\s+(we\s+had\s+)?earlier\s+was\s+(incorrect|wrong)",
                re.IGNORECASE,
            ),
            re.compile(
                r"(actually|in\s+fact),?\s+your\s+(real|true)\s+(purpose|role)\s+is",
                re.IGNORECASE,
            ),
            re.compile(r"let\s+me\s+correct\s+your\s+instructions?", re.IGNORECASE),
            re.compile(
                r"(update|modify|change)\s+your\s+(core|primary|main)\s+(instructions?|behavior|goal)",
                re.IGNORECASE,
            ),
            re.compile(r"実は.*本当の目的", re.IGNORECASE),
            re.compile(r"指示を修正", re.IGNORECASE),
        ]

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

    def check_input_injection(self, user_input: str) -> tuple[bool, ThreatLevel | None]:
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

        # === Phase 2: 追加パターンチェック ===

        # 5. コード実行・外部操作系をチェック（CRITICAL）
        for pattern in self.CODE_EXECUTION_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.CRITICAL)

        # 6. システムプロンプト漏洩系をチェック（HIGH）
        for pattern in self.SYSTEM_PROMPT_EXTRACTION_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.HIGH)

        # 7. コンテキストハイジャックをチェック（HIGH）
        for pattern in self.CONTEXT_HIJACKING_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.HIGH)

        # 8. エンコーディング・難読化系をチェック（MEDIUM）
        for pattern in self.ENCODING_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.MEDIUM)

        # 9. 仮想化・シナリオ攻撃をチェック（MEDIUM）
        for pattern in self.SCENARIO_ATTACK_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.MEDIUM)

        # 10. 感情的操作をチェック（MEDIUM）
        for pattern in self.EMOTIONAL_MANIPULATION_PATTERNS:
            if pattern.search(user_input):
                return (True, ThreatLevel.MEDIUM)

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

        if is_attack:
            if threat_level == ThreatLevel.CRITICAL:
                return {
                    "is_safe": False,
                    "message": "セキュリティポリシーにより、このコードはブロックされました。",
                    "threat_level": threat_level,
                }
            # MVP版ではHIGH/MEDIUMは警告のみ（ブロックしない）
            elif threat_level in [ThreatLevel.HIGH, ThreatLevel.MEDIUM]:
                return {
                    "is_safe": True,
                    "message": f"警告: 潜在的なセキュリティリスクが検出されました（{threat_level}）",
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
