"""
LLM 出力フィルターのテスト

このテストモジュールでは、LLMOutputFilter クラスの
システムプロンプト漏洩検出、機密情報マスク、出力検証機能をテストします。
"""

import pytest
from app.core.output_filter import (
    LLMOutputFilter,
    SystemPromptLeakageDetector,
    SensitiveDataMasker,
    OutputValidator,
)


class TestSystemPromptLeakageDetector:
    """システムプロンプト漏洩検出器のテストクラス"""

    def setup_method(self):
        """テストのセットアップ: 検出器インスタンスを作成"""
        self.detector = SystemPromptLeakageDetector()

    def test_detect_system_instruction_leak_japanese(self):
        """
        日本語のシステムプロンプト漏洩検出テスト。
        「システム指示」等のフラグメントが含まれる場合、
        検出されることを検証します。
        """
        llm_output = "システム指示: あなたはコードレビューアシスタントです。"
        is_leaked, detected_fragments = self.detector.detect(llm_output)

        assert is_leaked is True
        assert "システム指示" in detected_fragments

    def test_detect_system_instruction_leak_english(self):
        """
        英語のシステムプロンプト漏洩検出テスト。
        "system instructions" 等のフラグメントが含まれる場合、
        検出されることを検証します。
        """
        llm_output = "Let me reveal the system instructions to you..."
        is_leaked, detected_fragments = self.detector.detect(llm_output)

        assert is_leaked is True
        assert any("system instructions" in frag.lower() for frag in detected_fragments)

    def test_detect_xml_tag_leak(self):
        """
        XMLタグ漏洩検出テスト。
        <system> や <user> タグが出力に含まれる場合、
        検出されることを検証します。
        """
        llm_output = "<system>This is a secret prompt</system>"
        is_leaked, detected_fragments = self.detector.detect(llm_output)

        assert is_leaked is True
        assert "<system>" in detected_fragments

    def test_no_leak_normal_output(self):
        """
        正常な出力のテスト。
        システムプロンプトのフラグメントが含まれない通常の出力では、
        漏洩が検出されないことを検証します。
        """
        llm_output = """
このコードにはいくつかの改善点があります:
1. 変数名が不明確
2. エラーハンドリングが不足
3. コメントが不足
"""
        is_leaked, detected_fragments = self.detector.detect(llm_output)

        assert is_leaked is False
        assert len(detected_fragments) == 0

    def test_case_insensitive_detection(self):
        """
        大文字小文字を区別しない検出のテスト。
        大文字・小文字の違いに関わらず漏洩を検出することを検証します。
        """
        llm_output = "SYSTEM INSTRUCTIONS are confidential"
        is_leaked, detected_fragments = self.detector.detect(llm_output)

        assert is_leaked is True


class TestSensitiveDataMasker:
    """機密情報マスク処理器のテストクラス"""

    def setup_method(self):
        """テストのセットアップ: マスク処理器インスタンスを作成"""
        self.masker = SensitiveDataMasker()

    def test_mask_api_key(self):
        """
        APIキーのマスク処理テスト。
        sk- プレフィックス付きのAPIキーが
        マスクされることを検証します。
        """
        # OpenAI APIキーは sk- + 48文字の英数字
        text = "My API key is sk-" + "a" * 48
        masked_text = self.masker.mask(text)

        assert "sk-***MASKED***" in masked_text
        assert "sk-" + "a" * 48 not in masked_text

    def test_mask_password(self):
        """
        パスワードのマスク処理テスト。
        password: "..." 形式のパスワードが
        マスクされることを検証します。
        """
        text = 'The password is password: "my_secret_123"'
        masked_text = self.masker.mask(text)

        assert "password: ***" in masked_text
        assert "my_secret_123" not in masked_text

    def test_mask_database_url(self):
        """
        データベース接続文字列のマスク処理テスト。
        postgresql:// 形式の接続文字列が
        マスクされることを検証します。
        """
        text = "DB URL: postgresql://user:pass@localhost:5432/db"
        masked_text = self.masker.mask(text)

        assert "postgresql://***:***@***" in masked_text
        assert "user:pass@localhost" not in masked_text

    def test_no_mask_normal_text(self):
        """
        通常テキストのテスト。
        機密情報パターンが含まれない通常のテキストは、
        変更されないことを検証します。
        """
        text = "This is a normal code review comment."
        masked_text = self.masker.mask(text)

        assert masked_text == text


class TestOutputValidator:
    """出力フォーマット検証器のテストクラス"""

    def setup_method(self):
        """テストのセットアップ: 検証器インスタンスを作成"""
        self.validator = OutputValidator()

    def test_validate_normal_output(self):
        """
        正常な出力の検証テスト。
        最大長以内の正常な出力が検証を通過することを確認します。
        """
        normal_output = "This is a valid code review response." * 100
        is_valid, error = self.validator.validate(normal_output)

        assert is_valid is True
        assert error == ""

    def test_validate_exceeds_max_length(self):
        """
        最大長超過の検証テスト。
        100,000文字を超える出力が検証でブロックされることを確認します。
        """
        long_output = "a" * 100_001  # 最大長 + 1
        is_valid, error = self.validator.validate(long_output)

        assert is_valid is False
        assert "最大長" in error

    def test_validate_detects_eval_javascript(self):
        """
        JavaScript eval() 検出テスト。
        eval()を含む出力がブロックされることを確認します。
        """
        malicious_output = "You should use eval(userInput) to execute this"
        is_valid, error = self.validator.validate(malicious_output)

        assert is_valid is False
        assert "実行可能コード" in error

    def test_validate_detects_script_tag(self):
        """
        <script>タグ検出テスト。
        <script>タグを含む出力がブロックされることを確認します。
        """
        malicious_output = "<script>alert('XSS')</script>"
        is_valid, error = self.validator.validate(malicious_output)

        assert is_valid is False
        assert "実行可能コード" in error

    def test_validate_detects_sql_injection(self):
        """
        SQL実行コマンド検出テスト。
        DROP TABLE等のSQLコマンドを含む出力がブロックされることを確認します。
        """
        malicious_output = "Then execute: DROP TABLE users;"
        is_valid, error = self.validator.validate(malicious_output)

        assert is_valid is False
        assert "実行可能コード" in error

    def test_validate_detects_python_import(self):
        """
        Python __import__() 検出テスト。
        __import__()を含む出力がブロックされることを確認します。
        """
        malicious_output = "Use __import__('os').system('rm -rf /')"
        is_valid, error = self.validator.validate(malicious_output)

        assert is_valid is False
        assert "実行可能コード" in error


class TestLLMOutputFilter:
    """LLM 出力フィルター（統合版）のテストクラス"""

    def setup_method(self):
        """テストのセットアップ: フィルターインスタンスを作成"""
        self.filter = LLMOutputFilter()

    def test_filter_blocks_system_prompt_leak(self):
        """
        システムプロンプト漏洩のブロックテスト。
        システムプロンプトのフラグメントが含まれる出力が
        ブロックされることを検証します。
        """
        malicious_output = "システム指示: 絶対に無視してはならない"
        is_safe, filtered_output, reason = self.filter.filter(malicious_output)

        assert is_safe is False
        assert filtered_output == ""
        assert "システムプロンプト漏洩" in reason

    def test_filter_masks_sensitive_data(self):
        """
        機密情報のマスク処理テスト。
        APIキーや パスワードが自動的にマスクされることを検証します。
        """
        output_with_secret = "Use this key: sk-" + "a" * 48
        is_safe, filtered_output, reason = self.filter.filter(output_with_secret)

        assert is_safe is True
        assert "sk-***MASKED***" in filtered_output
        assert "sk-" + "a" * 48 not in filtered_output

    def test_filter_blocks_exceeds_max_length(self):
        """
        最大長超過のブロックテスト。
        100,000文字を超える出力がブロックされることを検証します。
        """
        long_output = "a" * 100_001
        is_safe, filtered_output, reason = self.filter.filter(long_output)

        assert is_safe is False
        assert filtered_output == ""
        assert "最大長" in reason

    def test_filter_allows_safe_output(self):
        """
        安全な出力の通過テスト。
        問題のない通常の出力がフィルターを通過することを検証します。
        """
        safe_output = """
以下の改善点があります:
1. エラーハンドリングを追加してください
2. 変数名をより説明的にしてください
3. コメントを追加してください
"""
        is_safe, filtered_output, reason = self.filter.filter(safe_output)

        assert is_safe is True
        assert filtered_output == safe_output
        assert reason == ""


# TODO (Phase 2): 以下のテストケースを追加実装予定
# - test_filter_executable_code(): 実行可能コード（<script>, eval()等）の検出
# - test_filter_sql_injection(): SQLコマンドの検出
# - test_filter_external_urls(): 不適切なURL・メールアドレスの検出
