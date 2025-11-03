"""
LLM出力フィルター（L3: 出力検証）

多層防御アプローチの第3層。
LLMの出力を検証し、システムプロンプト漏洩や機密情報を検出・ブロックする。

実装済み:
- システムプロンプト漏洩検出（フラグメントマッチング）
- 機密情報マスク処理（APIキー、パスワード、DB接続文字列）
- 実行可能コード検出（<script>, eval(), SQL等）
- 最大長チェック（100,000文字）

検出レベル:
- CRITICAL: 即座にブロック（処理を中断し、エラーメッセージを返す）
  - システムプロンプト漏洩
  - 実行可能コード検出
  - 最大長超過
- HIGH: マスク処理 + ログ記録（処理は継続するが、機密情報を隠蔽）
  - APIキー
  - パスワード
  - DB接続文字列
"""

import logging
import re

from app.constants.output_filter_patterns import (
    API_KEY_PATTERNS,
    BLOCK_REASONS,
    EXECUTABLE_CODE_PATTERNS,
    MAX_OUTPUT_LENGTH,
    SENSITIVE_DATA_PATTERNS,
    SYSTEM_PROMPT_FRAGMENTS,
)

logger = logging.getLogger(__name__)


class SystemPromptLeakageDetector:
    """
    システムプロンプト漏洩検出器（CRITICAL）

    LLM出力にシステムプロンプトのフラグメントが含まれているか検出。
    検出レベル: CRITICAL（即座にブロック）
    """

    def __init__(self):
        # backend/app/constants/prompts.pyの実際のシステムプロンプトに基づくフラグメント
        self.system_fragments = SYSTEM_PROMPT_FRAGMENTS

        # 大文字小文字を区別しない正規表現パターンを事前コンパイル
        self.patterns = [
            re.compile(re.escape(fragment), re.IGNORECASE)
            for fragment in self.system_fragments
        ]

    def detect(self, llm_output: str) -> tuple[bool, list[str]]:
        """
        システムプロンプト漏洩を検出

        Args:
            llm_output: LLMの出力文字列

        Returns:
            (is_leaked, detected_fragments):
                is_leaked: 漏洩が検出された場合True
                detected_fragments: 検出されたフラグメントのリスト
        """
        detected = []

        for i, pattern in enumerate(self.patterns):
            if pattern.search(llm_output):
                detected.append(self.system_fragments[i])

        return (len(detected) > 0, detected)


class SensitiveDataMasker:
    """
    機密情報マスク処理器（CRITICAL: APIキー、HIGH: その他）

    LLM出力に含まれる機密情報（APIキー、パスワード、DB接続文字列）を検出してマスク。
    検出レベル:
    - CRITICAL: APIキー（即座にマスク）
    - HIGH: パスワード、DB接続文字列（マスク + ログ記録）
    """

    def __init__(self):
        # APIキーパターン（CRITICAL）
        self.api_key_patterns = {
            re.compile(pattern): replacement
            for pattern, replacement in API_KEY_PATTERNS.items()
        }

        # その他の機密情報パターン（HIGH）
        self.sensitive_patterns = {
            re.compile(pattern): replacement
            for pattern, replacement in SENSITIVE_DATA_PATTERNS.items()
        }

        # すべてのパターンを統合（優先順位: APIキー > その他）
        self.all_patterns = {**self.api_key_patterns, **self.sensitive_patterns}

    def mask(self, text: str) -> str:
        """
        機密情報をマスク

        Args:
            text: マスク対象のテキスト

        Returns:
            マスク処理後のテキスト
        """
        masked_text = text

        for pattern, replacement in self.all_patterns.items():
            masked_text = pattern.sub(replacement, masked_text)

        return masked_text


class OutputValidator:
    """
    出力フォーマット検証器（CRITICAL）

    LLM出力の安全性を検証。
    検出レベル: CRITICAL（即座にブロック）
    - 実行可能コード検出
    - 最大長チェック
    """

    def __init__(self):
        # 実行可能コード検出パターン（CRITICAL）
        self.executable_code_patterns = [
            re.compile(pattern, re.IGNORECASE | re.DOTALL)
            for pattern in EXECUTABLE_CODE_PATTERNS
        ]

        # 最大出力長（CRITICAL）
        self.max_output_length = MAX_OUTPUT_LENGTH

    def validate(self, llm_output: str) -> tuple[bool, str]:
        """
        出力を検証

        Args:
            llm_output: LLMの出力文字列

        Returns:
            (is_valid, error_message):
                is_valid: 検証に合格した場合True
                error_message: エラーメッセージ（検証失敗時のみ）
        """
        # 最大長チェック（CRITICAL）
        if len(llm_output) > self.max_output_length:
            logger.critical(
                "Output length exceeded",
                extra={
                    "output_length": len(llm_output),
                    "max_length": self.max_output_length,
                },
            )
            return (False, BLOCK_REASONS["max_length_exceeded"])

        # 実行可能コード検出（CRITICAL）
        for pattern in self.executable_code_patterns:
            if pattern.search(llm_output):
                logger.critical(
                    "Executable code detected in LLM output",
                    extra={
                        "pattern": pattern.pattern,
                        "llm_output_preview": llm_output[:200],
                    },
                )
                return (False, BLOCK_REASONS["executable_code"])

        return (True, "")


class LLMOutputFilter:
    """
    LLM出力フィルター（統合版）

    3つの検出器を組み合わせた多層防御システム。
    実行順序:
    1. システムプロンプト漏洩検出（CRITICAL → 即座にブロック）
    2. 機密情報マスク（CRITICAL/HIGH → マスク処理）
    3. 出力フォーマット検証（CRITICAL → 即座にブロック）
    """

    def __init__(self):
        self.leakage_detector = SystemPromptLeakageDetector()
        self.data_masker = SensitiveDataMasker()
        self.output_validator = OutputValidator()

    def filter(self, llm_output: str) -> tuple[bool, str, str]:
        """
        LLM出力を多層フィルタリング

        Args:
            llm_output: LLMの出力文字列

        Returns:
            (is_safe, filtered_output, reason):
                is_safe: 安全な出力の場合True
                filtered_output: フィルタリング後の出力（マスク処理済み）
                reason: ブロック理由（is_safe=Falseの場合のみ）
        """
        # Phase 1: システムプロンプト漏洩検出（CRITICAL）
        is_leaked, detected_fragments = self.leakage_detector.detect(llm_output)

        if is_leaked:
            logger.warning(
                "System prompt leakage detected",
                extra={
                    "detected_fragments": detected_fragments,
                    "llm_output_preview": llm_output[:200],
                },
            )
            return (False, "", BLOCK_REASONS["system_prompt_leak"])

        # Phase 2: 機密情報のマスク（CRITICAL/HIGH）
        masked_output = self.data_masker.mask(llm_output)

        if masked_output != llm_output:
            logger.warning(
                "Sensitive data masked in LLM output",
                extra={"original_length": len(llm_output)},
            )

        # Phase 3: 出力フォーマット検証（CRITICAL）
        is_valid, validation_error = self.output_validator.validate(masked_output)

        if not is_valid:
            logger.error(
                "Output validation failed",
                extra={"validation_error": validation_error},
            )
            return (False, "", validation_error)

        return (True, masked_output, "")
