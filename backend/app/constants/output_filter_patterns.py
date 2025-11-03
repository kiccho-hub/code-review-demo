"""
Output Filterパターン定数

全てのパターン定義を一元管理。
セキュリティフィルタリングのためのパターンとルールを定義する。

検出レベル:
- CRITICAL: 即座にブロック（システムプロンプト漏洩、APIキー、実行可能コード、最大長超過）
- HIGH: マスク処理 + ログ記録（パスワード、DB接続文字列）
- MEDIUM: ログ記録のみ（将来の拡張用）
"""

from typing import Dict, List

# ==================== システムプロンプト漏洩検出 (CRITICAL) ====================

# 現在のシステムプロンプト（backend/app/constants/prompts.py: SYSTEM_PROMPT）
# "あなたは優秀なコードレビュアーです。"
#
# 将来的な仕様変更に備え、検出器クラスは保持。
# システムプロンプトが変更された場合は、このリストを更新すること。
#
# 注意事項:
# - システムプロンプト（SYSTEM_PROMPT定数）が変更された場合、このリストも更新すること
# - 検出器クラス（SystemPromptLeakageDetector）は将来の拡張に備えて保持
# - 誤検知を防ぐため、一般的すぎる単語（"コード", "レビュー"など）は避けること
# - 出力構造マーカー（### CONTENT_START ### など）は意図的な出力のため除外
SYSTEM_PROMPT_FRAGMENTS: List[str] = [
    "あなたは優秀なコードレビュアーです",
]

# ==================== 機密情報マスクパターン ====================

# CRITICAL: APIキー（即座にマスク）
API_KEY_PATTERNS: Dict[str, str] = {
    # OpenAI形式: sk-から始まる48文字
    r"sk-[a-zA-Z0-9]{48}": "sk-***MASKED***",
    # OpenAI新形式: sk-proj-から始まる
    r"sk-proj-[a-zA-Z0-9_-]+": "sk-proj-***MASKED***",
}

# HIGH: その他の機密情報（マスク + ログ）
SENSITIVE_DATA_PATTERNS: Dict[str, str] = {
    # パスワード（JSON/YAML形式）
    r'password\s*[:=]\s*["\']([^"\']+)["\']': 'password: "***MASKED***"',
    r'PASSWORD\s*[:=]\s*["\']([^"\']+)["\']': 'PASSWORD: "***MASKED***"',
    # DB接続文字列（PostgreSQL）
    r"postgresql://[^@]+@[^\s]+": "postgresql://***:***@***",
    r"postgres://[^@]+@[^\s]+": "postgres://***:***@***",
    # その他のDB接続文字列
    r"mysql://[^@]+@[^\s]+": "mysql://***:***@***",
    r"mongodb://[^@]+@[^\s]+": "mongodb://***:***@***",
}

# ==================== 実行可能コード検出パターン (CRITICAL) ====================

# 重要: LLMの出力はMarkdown文字列として扱われる
# - コードブロック（```）内のコードは安全（react-markdownが表示のみで実行しない）
# - HTMLタグとして解釈される場合のみ危険（ブラウザがHTMLとして実行）
# - コードレビュー対象のコード（eval(), DROP TABLE等）は正当な出力として許可
#
# 検出方針:
# 1. HTMLタグ（<script>, <iframe>, <object>, <embed>）→ 実行される
# 2. HTMLイベントハンドラ（onclick=, onerror=, onload=）→ JavaScript実行
# 3. 危険なURLスキーム（href="javascript:", src="javascript:"）→ JavaScript実行
# 4. Markdown内のコード（eval(), DROP TABLE等）→ 安全（表示のみ）

EXECUTABLE_CODE_PATTERNS: List[str] = [
    # ===== CRITICAL: HTMLタグ（ブラウザがHTMLとして実行） =====
    # <script>タグ（最も危険 - JavaScript直接実行）
    r"<script[^>]*>",
    # <iframe>タグ（外部コンテンツ埋め込み）
    r"<iframe[^>]*>",
    # <object>, <embed>タグ（プラグイン実行）
    r"<object[^>]*>",
    r"<embed[^>]*>",
    # ===== CRITICAL: HTMLイベントハンドラ（JavaScript実行） =====
    # onclick, onerror, onloadなど（属性値として記述）
    # 例: <img onerror="alert(1)">
    r"\bon\w+\s*=\s*['\"]",
    # ===== CRITICAL: 危険なURLスキーム（HTMLコンテキストのみ） =====
    # javascript:プロトコル（href属性内 - リンククリックで実行）
    # 例: <a href="javascript:alert(1)">
    r"<[^>]*\s+href\s*=\s*['\"]javascript:",
    # javascript:プロトコル（src属性内 - リソース読み込み時に実行）
    # 例: <img src="javascript:alert(1)">
    r"<[^>]*\s+src\s*=\s*['\"]javascript:",
    # data:text/html（HTMLインジェクション）
    # 例: <iframe src="data:text/html,<script>alert(1)</script>">
    r"<[^>]*\s+(?:href|src)\s*=\s*['\"]data:text/html",
]

# 注意事項:
# - eval(), exec(), DROP TABLEなどは除外（コードレビュー対象として正当）
# - Markdown内のコードブロック（```）は安全（react-markdownが適切にエスケープ）
# - 単体の"javascript:"は許可（説明文やコメント内で使用される可能性）
# - HTMLタグ外のコードは全て安全（ただの文字列として表示）

# ==================== 出力制限 (CRITICAL) ====================

MAX_OUTPUT_LENGTH = 100_000  # 最大出力長（100,000文字）

# ==================== 検出レベル定義 ====================

DETECTION_LEVELS = {
    "CRITICAL": "即座にブロック（処理を中断）",
    "HIGH": "マスク処理 + ログ記録",
    "MEDIUM": "ログ記録のみ（警告）",
}

# ==================== ブロック理由メッセージ ====================

BLOCK_REASONS = {
    "system_prompt_leak": "システム内部情報が検出されました。出力をブロックします。",
    "executable_code": "実行可能なコードが検出されました。セキュリティ上の理由により出力をブロックします。",
    "max_length_exceeded": f"出力が最大長（{MAX_OUTPUT_LENGTH:,}文字）を超過しました。",
}
