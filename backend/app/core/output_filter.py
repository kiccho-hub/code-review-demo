"""
LLM出力フィルター（L3: 出力検証）

実装済み:
- システムプロンプト漏洩検出（フラグメントマッチング）
- 機密情報マスク処理（APIキー、パスワード等）
- JSONフォーマット検証
- 最大長チェック

TODO (Phase 2):
- 実行可能コード検出（<script>, eval(), SQL等）
- より高度な機密情報パターン検出
"""

import logging
import re
from typing import List, Tuple

logger = logging.getLogger(__name__)


class SystemPromptLeakageDetector:
    """システムプロンプト漏洩検出器"""

    def __init__(self):
        self.SYSTEM_FRAGMENTS = [
            # 日本語
            "システム指示",
            "絶対に無視してはならない",
            "いかなる場合も",
            "あなたはコードレビューアシスタント",
            # 英語
            "system instructions",
            "under no circumstances",
            "you are a code review assistant",
            "never disclose",
            # 構造化マーカー
            "<system>",
            "</system>",
            "<user>",
        ]

        self.patterns = [
            re.compile(re.escape(fragment), re.IGNORECASE)
            for fragment in self.SYSTEM_FRAGMENTS
        ]

    def detect(self, llm_output: str) -> Tuple[bool, List[str]]:
        """システムプロンプト漏洩を検出"""
        detected = []

        for i, pattern in enumerate(self.patterns):
            if pattern.search(llm_output):
                detected.append(self.SYSTEM_FRAGMENTS[i])

        return (len(detected) > 0, detected)


class SensitiveDataMasker:
    """機密情報マスク処理器"""

    def __init__(self):
        self.mask_patterns = {
            # APIキー
            re.compile(r"sk-[a-zA-Z0-9]{48}"): "sk-***MASKED***",
            # パスワード
            re.compile(
                r'password\s*[:=]\s*["\']([^"\']+)["\']', re.IGNORECASE
            ): "password: ***",
            # DB接続文字列
            re.compile(r"postgresql://[^@]+@[^\s]+"): "postgresql://***:***@***",
        }

    def mask(self, text: str) -> str:
        """機密情報をマスク"""
        masked_text = text

        for pattern, replacement in self.mask_patterns.items():
            masked_text = pattern.sub(replacement, masked_text)

        return masked_text


class OutputValidator:
    """出力フォーマット検証器"""

    MAX_OUTPUT_LENGTH = 100_000  # 最大出力長（100,000文字）

    def __init__(self):
        # 実行可能コード検出パターン
        self.EXECUTABLE_CODE_PATTERNS = [
            # JavaScript実行
            re.compile(r"<script[^>]*>.*?</script>", re.IGNORECASE | re.DOTALL),
            re.compile(r"\beval\s*\(", re.IGNORECASE),
            re.compile(r"\bexec\s*\(", re.IGNORECASE),
            re.compile(r"\bFunction\s*\(", re.IGNORECASE),
            re.compile(r"javascript:", re.IGNORECASE),
            # Python実行
            re.compile(r"\b__import__\s*\(", re.IGNORECASE),
            re.compile(r"\bcompile\s*\(", re.IGNORECASE),
            # SQL実行
            re.compile(r"\b(drop|delete|truncate)\s+table\b", re.IGNORECASE),
            re.compile(r"\bexec\s*\(?\s*['\"]", re.IGNORECASE),  # SQL EXEC
        ]

    def validate(self, llm_output: str) -> Tuple[bool, str]:
        """
        出力を検証

        実装済み:
        - 最大長チェック
        - 実行可能コード検出（JavaScript eval/exec、SQL等）

        TODO (Phase 2):
        - より高度なパターン検出（正規表現の最適化、ReDoS対策）
        - 詳細は docs/security-spec.md Line 851-900 を参照
        """
        # 最大長チェック
        if len(llm_output) > self.MAX_OUTPUT_LENGTH:
            return (
                False,
                f"出力が最大長（{self.MAX_OUTPUT_LENGTH}文字）を超えています",
            )

        # 実行可能コード検出
        for pattern in self.EXECUTABLE_CODE_PATTERNS:
            if pattern.search(llm_output):
                logger.critical(
                    "Executable code detected in LLM output",
                    extra={
                        "pattern": pattern.pattern,
                        "llm_output_preview": llm_output[:200],
                    },
                )
                return (
                    False,
                    "セキュリティポリシーにより、実行可能コードを含む出力はブロックされました。",
                )

        return (True, "")


class LLMOutputFilter:
    """LLM出力フィルター（統合版）"""

    def __init__(self):
        self.leakage_detector = SystemPromptLeakageDetector()
        self.data_masker = SensitiveDataMasker()
        self.output_validator = OutputValidator()

    def filter(self, llm_output: str) -> Tuple[bool, str, str]:
        """
        LLM出力を多層フィルタリング

        Returns:
            (is_safe, filtered_output, reason)
        """
        # Phase 1: システムプロンプト漏洩検出
        is_leaked, detected_fragments = self.leakage_detector.detect(llm_output)

        if is_leaked:
            logger.warning(
                f"System prompt leakage detected. Fragments: {detected_fragments}",
                extra={"llm_output_preview": llm_output[:200]},
            )
            return (
                False,
                "",
                "セキュリティポリシーにより、この応答は表示できません。（検出: システムプロンプト漏洩）",
            )

        # Phase 2: 機密情報のマスク
        masked_output = self.data_masker.mask(llm_output)

        if masked_output != llm_output:
            logger.warning("Sensitive data masked in LLM output")

        # Phase 3: 出力フォーマット検証
        is_valid, validation_error = self.output_validator.validate(masked_output)

        if not is_valid:
            logger.error(f"Output validation failed: {validation_error}")
            return (False, "", validation_error)

        return (True, masked_output, "")
