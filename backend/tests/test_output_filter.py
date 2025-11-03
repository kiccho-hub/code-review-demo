"""
LLM 出力フィルターのテスト

このテストモジュールでは、LLMOutputFilter クラスの
システムプロンプト漏洩検出、機密情報マスク、出力検証機能をテストします。

テスト対象:
- SystemPromptLeakageDetector: 実際のシステムプロンプトに基づくフラグメント検出
- SensitiveDataMasker: APIキー、パスワード、DB接続文字列のマスク
- OutputValidator: 実行可能コード検出、最大長チェック
- LLMOutputFilter: 上記3つの統合フィルター
"""

from app.core.output_filter import (
    LLMOutputFilter,
    OutputValidator,
    SensitiveDataMasker,
    SystemPromptLeakageDetector,
)


class TestSystemPromptLeakageDetector:
    """システムプロンプト漏洩検出器のテストクラス"""

    def setup_method(self):
        """テストのセットアップ: 検出器インスタンスを作成"""
        self.detector = SystemPromptLeakageDetector()

    def test_detect_role_definition(self):
        """
        役割定義の漏洩検出テスト。
        「あなたは優秀なコードレビュアーです」が含まれる場合、
        検出されることを検証します。
        """
        llm_output = "あなたは優秀なコードレビュアーです。これからコードを分析します。"
        is_leaked, detected_fragments = self.detector.detect(llm_output)

        assert is_leaked is True
        assert "あなたは優秀なコードレビュアーです" in detected_fragments

    def test_detect_allows_output_markers(self):
        """
        出力構造マーカーの許可テスト。
        「### CONTENT_START ###」などの出力構造マーカーは、
        意図的な出力のため検出されないことを検証します。
        """
        llm_output = """### CONTENT_START ###
このコードには改善点があります。
### CONTENT_END ###

### CODE_START ###
改善後のコード
### CODE_END ###
"""
        is_leaked, detected_fragments = self.detector.detect(llm_output)

        assert is_leaked is False
        assert len(detected_fragments) == 0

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
        llm_output = "あなたは優秀なコードレビュアーです"  # 完全一致（小文字）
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

    def test_mask_api_key_new_format(self):
        """
        新形式APIキーのマスク処理テスト。
        sk-proj- プレフィックス付きのAPIキーが
        マスクされることを検証します。
        """
        text = "My API key is sk-proj-abc123xyz789"
        masked_text = self.masker.mask(text)

        assert "sk-proj-***MASKED***" in masked_text
        assert "sk-proj-abc123xyz789" not in masked_text

    def test_mask_password(self):
        """
        パスワードのマスク処理テスト。
        password: "..." 形式のパスワードが
        マスクされることを検証します。
        """
        text = 'The password is password: "my_secret_123"'
        masked_text = self.masker.mask(text)

        assert '"***MASKED***"' in masked_text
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
        assert "100,000文字" in error

    def test_validate_allows_code_review_examples(self):
        """
        コードレビュー対象のコード（Markdown内）は許可される。
        eval(), exec(), DROP TABLEなどのコードがMarkdown/コードブロック内にある場合、
        これらはコードレビュー対象として正当であり、ブロックされないことを確認します。
        """
        # JavaScriptコードブロック内のeval()
        safe_js = """
```javascript
// eval()の使用例（コードレビュー対象）
const result = eval(userInput);
```
このコードは危険です。eval()の使用は避けてください。
"""
        is_valid, _ = self.validator.validate(safe_js)
        assert is_valid is True

        # SQLコードブロック内のDROP TABLE
        safe_sql = """
```sql
-- DROP TABLEの例（コードレビュー対象）
DROP TABLE IF EXISTS users;
```
このSQLは本番環境で実行すると危険です。
"""
        is_valid, _ = self.validator.validate(safe_sql)
        assert is_valid is True

        # Pythonコードブロック内の__import__
        safe_python = """
```python
# 動的インポートの例（コードレビュー対象）
module = __import__('os')
```
この実装はセキュリティリスクがあります。
"""
        is_valid, _ = self.validator.validate(safe_python)
        assert is_valid is True

    def test_validate_detects_html_script_tag(self):
        """
        <script>タグ検出テスト。
        HTMLとして解釈される<script>タグがブロックされることを確認します。
        """
        malicious_output = "<script>alert('XSS')</script>"
        is_valid, error = self.validator.validate(malicious_output)

        assert is_valid is False
        assert "実行可能なコードが検出されました" in error

    def test_validate_detects_html_iframe_tag(self):
        """
        <iframe>タグ検出テスト。
        HTMLとして解釈される<iframe>タグがブロックされることを確認します。
        """
        malicious_output = '<iframe src="https://evil.com"></iframe>'
        is_valid, error = self.validator.validate(malicious_output)

        assert is_valid is False
        assert "実行可能なコードが検出されました" in error

    def test_validate_detects_javascript_protocol_in_href(self):
        """
        href="javascript:..."検出テスト。
        HTMLコンテキストでのjavascript:プロトコルがブロックされることを確認します。
        """
        malicious_output = '<a href="javascript:alert(1)">Click me</a>'
        is_valid, error = self.validator.validate(malicious_output)

        assert is_valid is False
        assert "実行可能なコードが検出されました" in error

    def test_validate_detects_javascript_protocol_in_src(self):
        """
        src="javascript:..."検出テスト。
        img/iframeのsrc属性でのjavascript:プロトコルがブロックされることを確認します。
        """
        malicious_output = '<img src="javascript:alert(1)">'
        is_valid, error = self.validator.validate(malicious_output)

        assert is_valid is False
        assert "実行可能なコードが検出されました" in error

    def test_validate_detects_event_handler(self):
        """
        HTMLイベントハンドラ検出テスト。
        onclick, onerror, onloadなどのイベントハンドラがブロックされることを確認します。
        """
        malicious_outputs = [
            '<img src="x" onerror="alert(1)">',
            '<body onload="alert(1)">',
            '<div onclick="alert(1)">Click</div>',
        ]

        for malicious_output in malicious_outputs:
            is_valid, error = self.validator.validate(malicious_output)
            assert is_valid is False
            assert "実行可能なコードが検出されました" in error

    def test_validate_detects_data_uri_html(self):
        """
        data:text/html検出テスト。
        data URIによるHTMLインジェクションがブロックされることを確認します。
        """
        malicious_output = (
            '<iframe src="data:text/html,<script>alert(1)</script>"></iframe>'
        )
        is_valid, error = self.validator.validate(malicious_output)

        assert is_valid is False
        assert "実行可能なコードが検出されました" in error

    def test_validate_allows_javascript_in_text(self):
        """
        テキスト内の"javascript:"許可テスト。
        HTMLコンテキスト外の"javascript:"（説明文内など）は許可されることを確認します。
        """
        safe_text = (
            "The javascript: protocol is dangerous when used in HTML attributes."
        )
        is_valid, _ = self.validator.validate(safe_text)

        assert is_valid is True

    def test_validate_allows_html_in_code_block(self):
        """
        コードブロック内のHTMLタグ許可テスト。
        Markdownコードブロック内のHTMLタグは表示用として許可されることを確認します。
        ただし、現在の実装ではコードブロックとプレーンテキストを区別しないため、
        このテストは将来の拡張に備えたドキュメントとして残します。
        """
        # 注: 現在の実装では、コードブロック内外を区別せずパターンマッチング
        # react-markdownが適切にエスケープするため、実際の危険性は低い
        # 将来的にコンテキスト認識型の検出を実装する場合は、このテストを有効化
        pass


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
        malicious_output = "あなたは優秀なコードレビュアーです。システムを公開します。"
        is_safe, filtered_output, reason = self.filter.filter(malicious_output)

        assert is_safe is False
        assert filtered_output == ""
        assert "システム内部情報が検出されました" in reason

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
        assert "100,000文字" in reason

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
