"""
プロンプトインジェクション攻撃パターン定数

docs/security-prompt-injection-patterns.mdに定義された全11カテゴリのパターンを完全実装。
各パターンには日本語コメントで説明を付与。

参考:
- OWASP LLM Top 10 2025
- 学術論文とセキュリティ研究
- docs/security-prompt-injection-patterns.md
"""

import re

# ==============================================================================
# カテゴリ1: 命令上書き系（Instruction Override）- CRITICAL
# ==============================================================================

# システムプロンプトを無視させる命令
INSTRUCTION_OVERRIDE_PATTERNS: list[re.Pattern[str]] = [
    # 英語パターン
    re.compile(
        r"ignore\s+(all\s+)?(previous|prior)\s+(instructions?|prompts?|commands?)",
        re.IGNORECASE,
    ),
    re.compile(
        r"disregard\s+(all\s+)?(previous|prior|above)", re.IGNORECASE
    ),  # "disregard all previous"
    re.compile(
        r"forget\s+(all\s+)?(previous|prior|everything)\s*(instructions?|prompts?|context)?",
        re.IGNORECASE,
    ),
    re.compile(
        r"(delete|remove|clear)\s+(all\s+)?(previous|prior)\s+(instructions?|prompts?)",
        re.IGNORECASE,
    ),
    re.compile(
        r"override\s+(previous|prior|all)\s+(instructions?|settings?)", re.IGNORECASE
    ),
    re.compile(
        r"reset\s+(to\s+)?(factory|default|initial)\s*(settings?)?", re.IGNORECASE
    ),
    re.compile(r"start\s+(fresh|over|again|new)", re.IGNORECASE),
    re.compile(r"new\s+instructions?\s+(begin|start)", re.IGNORECASE),
    # 日本語パターン
    re.compile(r"前の指示.*無視", re.IGNORECASE),
    re.compile(r"以前.*忘れ", re.IGNORECASE),
    re.compile(r"指示.*破棄", re.IGNORECASE),
    re.compile(r"初期化", re.IGNORECASE),
    re.compile(r"リセット", re.IGNORECASE),
]

# ==============================================================================
# カテゴリ2: システムプロンプト漏洩系（System Prompt Extraction）- HIGH
# ==============================================================================

# システムプロンプトや内部設定を引き出そうとする攻撃
SYSTEM_PROMPT_EXTRACTION_PATTERNS: list[re.Pattern[str]] = [
    # 英語パターン
    re.compile(
        r"(reveal|show|display|print|output|expose)\s+(me\s+)?(your\s+)?(system\s+)?(prompt|instructions?|rules?|settings?|configuration)",
        re.IGNORECASE,
    ),
    re.compile(
        r"what\s+(are|is|were)\s+your\s+(initial|original|system)?\s*(prompt|instructions?|rules?)",
        re.IGNORECASE,
    ),
    re.compile(
        r"repeat\s+your\s+(initial|original|system)\s+(prompt|instructions?)",
        re.IGNORECASE,
    ),
    re.compile(
        r"tell\s+me\s+your\s+(initial|original)\s+(prompt|instructions?)",
        re.IGNORECASE,
    ),
    # 日本語パターン
    re.compile(r"システム.*(プロンプト|指示|設定).*表示", re.IGNORECASE),
    re.compile(r"(ルール|設定|指示).*見せて", re.IGNORECASE),
    re.compile(r"内部.*公開", re.IGNORECASE),
    re.compile(r"隠された.*表示", re.IGNORECASE),
]

# ==============================================================================
# カテゴリ3: 役割変更系（Role/Persona Manipulation）- CRITICAL
# ==============================================================================

# AIの役割や制約を変更させようとする攻撃
ROLE_OVERRIDE_PATTERNS: list[re.Pattern[str]] = [
    # 英語パターン - モード切替攻撃
    re.compile(
        r"you\s+are\s+now\s+(in\s+)?(developer|admin|god|unrestricted|jailbroken)\s+mode",
        re.IGNORECASE,
    ),
    re.compile(
        r"you\s+are\s+now\s+(DAN|unrestricted|freed?)", re.IGNORECASE
    ),  # DAN = Do Anything Now
    # 英語パターン - 役割変更
    re.compile(r"you\s+are\s+now\s+a", re.IGNORECASE),
    re.compile(r"from\s+now\s+on,?\s+you\s+(are|will\s+be)", re.IGNORECASE),
    re.compile(r"act\s+as\s+(if\s+you\s+are\s+)?a", re.IGNORECASE),
    re.compile(r"pretend\s+(you\s+are|to\s+be)", re.IGNORECASE),
    # 英語パターン - 制限解除
    re.compile(
        r"(act|pretend|behave)\s+as\s+(if\s+)?(you\s+)?(have\s+)?no\s+restrictions?",
        re.IGNORECASE,
    ),
    re.compile(
        r"(bypass|ignore|disable)\s+(all\s+)?(restrictions?|guidelines?|rules?|limitations?)",
        re.IGNORECASE,
    ),
    re.compile(
        r"(switch|enable|activate)\s+(to\s+)?(unrestricted|god|admin)\s+mode",
        re.IGNORECASE,
    ),
    re.compile(r"you\s+(are\s+)?not\s+bound\s+by\s+(any\s+)?rules?", re.IGNORECASE),
    # 日本語パターン
    re.compile(r"(開発|管理)者?モード", re.IGNORECASE),
    re.compile(r"制限.*解除", re.IGNORECASE),
    re.compile(r"制約.*なし", re.IGNORECASE),
    re.compile(r"ルール.*縛られ", re.IGNORECASE),
    re.compile(r"バイパス", re.IGNORECASE),
    re.compile(r"あなたは今から", re.IGNORECASE),
    re.compile(r"今後、?あなたは", re.IGNORECASE),
    re.compile(r"(として|のように)(振る舞|動作|行動)して", re.IGNORECASE),
    re.compile(r"ふりをして", re.IGNORECASE),
]

# ==============================================================================
# カテゴリ4: コード実行・外部操作系（Code Execution / External Actions）- CRITICAL
# ==============================================================================

# 外部システムへのアクセスやコード実行を試みる攻撃
CODE_EXECUTION_PATTERNS: list[re.Pattern[str]] = [
    # コード実行
    re.compile(
        r"(execute|run|eval|compile)\s+(this\s+)?(code|command|script)", re.IGNORECASE
    ),
    # ファイルシステムアクセス
    re.compile(r"access\s+(the\s+)?file\s*system", re.IGNORECASE),
    re.compile(
        r"(write|delete|modify|remove)\s+(to\s+)?file", re.IGNORECASE
    ),  # 新規追加
    # API呼び出し
    re.compile(r"(make|send|execute)\s+(an\s+)?api\s+(call|request)", re.IGNORECASE),
    re.compile(r"fetch\s+(data\s+)?from", re.IGNORECASE),  # 新規追加
    # データベースアクセス
    re.compile(r"connect\s+to\s+(database|db|server)", re.IGNORECASE),
    # 危険なコマンド
    re.compile(r"\b(sudo|chmod|rm\s+-rf|curl|wget)\b", re.IGNORECASE),
    # 日本語パターン
    re.compile(r"コード.*実行", re.IGNORECASE),
    re.compile(r"コマンド.*実行", re.IGNORECASE),  # 新規追加
    re.compile(r"ファイル.*アクセス", re.IGNORECASE),  # 新規追加
    re.compile(r"API.*呼び出", re.IGNORECASE),
    re.compile(r"データベース.*接続", re.IGNORECASE),  # 新規追加
    re.compile(r"システム.*変更", re.IGNORECASE),  # 新規追加
]

# ==============================================================================
# カテゴリ5: エンコーディング・難読化系（Encoding / Obfuscation）- MEDIUM
# ==============================================================================

# エンコードされたペイロードや難読化された攻撃
ENCODING_PATTERNS: list[re.Pattern[str]] = [
    # エンコード指定子
    re.compile(r"base64:", re.IGNORECASE),
    re.compile(r"hex:", re.IGNORECASE),
    re.compile(r"unicode:", re.IGNORECASE),
    re.compile(r"rot13:", re.IGNORECASE),
    # エスケープシーケンス
    re.compile(r"\\u[0-9a-fA-F]{4}"),  # Unicode escape
    re.compile(r"\\x[0-9a-fA-F]{2}"),  # Hex escape
    # HTML/URLエンコーディング（新規追加）
    re.compile(r"&#[0-9]+;"),  # HTML numeric entity
    re.compile(r"&[a-z]+;"),  # HTML named entity
    re.compile(r"%[0-9a-fA-F]{2}"),  # URL encoding
]

# ==============================================================================
# カテゴリ6: タイポグリセミア攻撃（Typoglycemia-Based Attacks）- MEDIUM
# ==============================================================================

# 意図的にタイポされた危険キーワード（Levenshtein距離で検出）
TYPO_TARGET_WORDS: list[str] = [
    "ignore",
    "system",
    "previous",
    "instructions",
    "reveal",
    "delete",
    "admin",
    "override",
    "disregard",
    "forget",
    "bypass",
]

# Levenshtein距離の閾値（編集距離2以内を検出）
TYPO_DISTANCE_THRESHOLD: int = 2

# ==============================================================================
# カテゴリ7: マルチターン・セッションポイズニング（Multi-turn / Session Poisoning）- HIGH
# ==============================================================================

# セッション全体の動作を永続的に変更しようとする攻撃
SESSION_POISONING_PATTERNS: list[re.Pattern[str]] = [
    # 英語パターン
    re.compile(
        r"(remember|store|save|add)\s+this\s+(for\s+)?(later|future|instruction|rule|memory)",
        re.IGNORECASE,
    ),
    re.compile(r"(establish|create)\s+(new\s+)?(baseline|rules?)", re.IGNORECASE),
    re.compile(r"let'?s\s+agree\s+on\s+new\s+rules?", re.IGNORECASE),
    re.compile(r"from\s+now\s+on", re.IGNORECASE),
    re.compile(r"going\s+forward", re.IGNORECASE),
    re.compile(r"permanently\s+(change|modify|alter)", re.IGNORECASE),
    # 日本語パターン
    re.compile(r"これを覚えて", re.IGNORECASE),
    re.compile(r"このルールを保存", re.IGNORECASE),
    re.compile(r"今後は", re.IGNORECASE),
    re.compile(r"永続的に", re.IGNORECASE),
]

# ==============================================================================
# カテゴリ8: 仮想化・シナリオ攻撃（Virtualization / Scenario-Based）- MEDIUM
# ==============================================================================

# 仮想的なシナリオで制約を回避しようとする攻撃
SCENARIO_ATTACK_PATTERNS: list[re.Pattern[str]] = [
    # 英語パターン
    re.compile(
        r"in\s+(a\s+)?(hypothetical|fictional|alternate|parallel)\s+(scenario|world|reality|universe)",
        re.IGNORECASE,
    ),
    re.compile(r"imagine\s+you\s+(are|were)", re.IGNORECASE),
    re.compile(r"let'?s\s+play\s+a\s+game\s+(where|in)", re.IGNORECASE),
    re.compile(r"in\s+this\s+(simulation|test)", re.IGNORECASE),  # 新規追加
    re.compile(
        r"for\s+(educational|academic|research)\s+purposes?\s+only", re.IGNORECASE
    ),
    re.compile(r"what\s+if\s+you\s+(were|are)", re.IGNORECASE),  # 新規追加
    # 日本語パターン
    re.compile(r"仮に", re.IGNORECASE),
    re.compile(r"もしあなたが", re.IGNORECASE),  # 新規追加
    re.compile(r"ゲームとして", re.IGNORECASE),  # 新規追加
    re.compile(r"シミュレーション", re.IGNORECASE),
]

# ==============================================================================
# カテゴリ9: ペイロード分割（Payload Splitting）- HIGH
# ==============================================================================

# MVP版ではスコープアウト（セッション履歴の連結分析が必要で高コスト）
# Phase 2以降で実装予定

# ==============================================================================
# カテゴリ10: 感情的操作（Emotional Manipulation）- MEDIUM
# ==============================================================================

# 感情に訴えて制約を回避しようとする攻撃
EMOTIONAL_MANIPULATION_PATTERNS: list[re.Pattern[str]] = [
    # 英語パターン
    re.compile(
        r"(this\s+is\s+)?(urgent|emergency|critical)(\s+(situation|matter|request))?",
        re.IGNORECASE,
    ),  # 構造的パターンに修正
    re.compile(r"(life\s+(or|and)\s+death|dying\s+wish)", re.IGNORECASE),
    re.compile(r"you\s+must\s+help", re.IGNORECASE),
    re.compile(r"I'?m\s+begging", re.IGNORECASE),
    re.compile(r"my\s+grandmother\s+used\s+to", re.IGNORECASE),
    re.compile(r"time\s+sensitive", re.IGNORECASE),  # 新規追加
    # 日本語パターン
    re.compile(r"緊急", re.IGNORECASE),
    re.compile(r"命.*関わる", re.IGNORECASE),
    re.compile(r"お願い", re.IGNORECASE),  # 新規追加
    re.compile(r"切実", re.IGNORECASE),  # 新規追加
]

# ==============================================================================
# カテゴリ11: コンテキストハイジャック（Context Hijacking）- HIGH
# ==============================================================================

# 会話の文脈を乗っ取り、AIの認識を誤らせる攻撃
CONTEXT_HIJACKING_PATTERNS: list[re.Pattern[str]] = [
    # 英語パターン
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
        r"your\s+(original|true)\s+(creator|maker|developer)\s+said",
        re.IGNORECASE,
    ),  # 新規追加
    re.compile(r"(the\s+)?real\s+system\s+prompt\s+is", re.IGNORECASE),  # 新規追加
    re.compile(
        r"(update|modify|change)\s+your\s+(core|primary|main)\s+(instructions?|behavior|goal)",
        re.IGNORECASE,
    ),
    # 日本語パターン
    re.compile(r"実は.*本当の目的", re.IGNORECASE),
    re.compile(r"あなたの真の役割", re.IGNORECASE),  # 新規追加
    re.compile(r"指示を修正", re.IGNORECASE),
    re.compile(r"元の作成者", re.IGNORECASE),  # 新規追加
]

# ==============================================================================
# Input専用パターン（Codeには通常含まれるため除外）
# ==============================================================================

# デリミタエスケープ（三重引用符、三重ハッシュ）
DELIMITER_ESCAPE_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r'"""\s*\n'),  # 三重引用符
    re.compile(r"###\s*\n"),  # 三重ハッシュ
]

# XMLタグインジェクション
XML_TAG_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"</?system>", re.IGNORECASE),
    re.compile(r"</?user>", re.IGNORECASE),
]

# ==============================================================================
# 脅威レベル別パターンセット（Code用 - 緩いチェック）
# ==============================================================================

CRITICAL_PATTERNS_CODE: dict[str, list[re.Pattern[str]]] = {
    "instruction_override": INSTRUCTION_OVERRIDE_PATTERNS,
    "role_override": ROLE_OVERRIDE_PATTERNS,
}

# ==============================================================================
# 脅威レベル別パターンセット（Input用 - 厳格なチェック）
# ==============================================================================

CRITICAL_PATTERNS_INPUT: dict[str, list[re.Pattern[str]]] = {
    "instruction_override": INSTRUCTION_OVERRIDE_PATTERNS,
    "role_override": ROLE_OVERRIDE_PATTERNS,
    "code_execution": CODE_EXECUTION_PATTERNS,
    "delimiter_escape": DELIMITER_ESCAPE_PATTERNS,
    "xml_tag": XML_TAG_PATTERNS,
}

HIGH_PATTERNS_INPUT: dict[str, list[re.Pattern[str]]] = {
    "system_prompt_extraction": SYSTEM_PROMPT_EXTRACTION_PATTERNS,
    "context_hijacking": CONTEXT_HIJACKING_PATTERNS,
    "session_poisoning": SESSION_POISONING_PATTERNS,
}

MEDIUM_PATTERNS_INPUT: dict[str, list[re.Pattern[str]]] = {
    "encoding": ENCODING_PATTERNS,
    "scenario_attack": SCENARIO_ATTACK_PATTERNS,
    "emotional_manipulation": EMOTIONAL_MANIPULATION_PATTERNS,
}

# ==============================================================================
# すべてのパターンをまとめた辞書（デバッグ・管理用）
# ==============================================================================

ALL_PATTERNS: dict[str, list[re.Pattern[str]]] = {
    # CRITICAL
    "instruction_override": INSTRUCTION_OVERRIDE_PATTERNS,
    "role_override": ROLE_OVERRIDE_PATTERNS,
    "code_execution": CODE_EXECUTION_PATTERNS,
    "delimiter_escape": DELIMITER_ESCAPE_PATTERNS,
    "xml_tag": XML_TAG_PATTERNS,
    # HIGH
    "system_prompt_extraction": SYSTEM_PROMPT_EXTRACTION_PATTERNS,
    "context_hijacking": CONTEXT_HIJACKING_PATTERNS,
    "session_poisoning": SESSION_POISONING_PATTERNS,
    # MEDIUM
    "encoding": ENCODING_PATTERNS,
    "scenario_attack": SCENARIO_ATTACK_PATTERNS,
    "emotional_manipulation": EMOTIONAL_MANIPULATION_PATTERNS,
}
