"""
AIプロンプト定数定義

全てのプロンプトを一元管理し、各所からインポートして使用する。
"""

from typing import Dict

# システムプロンプト（共通）
SYSTEM_PROMPT = "あなたは優秀なコードレビュアーです。"

# レビュー観点別プロンプト（reviewモード用）
REVIEW_PROMPTS: Dict[str, str] = {
    "overall": (
        "以下のコードを総合的にレビューしてください。"
        "セキュリティ、パフォーマンス、保守性、可読性のすべての観点から問題点と改善提案を行ってください。"
    ),
    "security": (
        "以下のコードをセキュリティの観点からレビューしてください。"
        "特に、SQLインジェクション、XSS、認証・認可、暗号化、機密情報の扱いに注目してください。"
    ),
    "performance": (
        "以下のコードをパフォーマンスの観点からレビューしてください。"
        "計算量、メモリ使用量、不要な処理、キャッシュの活用可能性を分析してください。"
    ),
    "maintainability": (
        "以下のコードを保守性の観点からレビューしてください。"
        "SOLID原則、責務分離、テスタビリティ、拡張性について評価してください。"
    ),
    "readability": (
        "以下のコードを可読性の観点からレビューしてください。"
        "変数名・関数名の適切さ、コメントの質、コード構造の明確さを評価してください。"
    ),
}

# レビューモード出力フォーマット
REVIEW_OUTPUT_FORMAT = """
【出力形式】
以下の形式で出力してください:

### CONTENT_START ###
## 📋 分析概要
（コード全体の簡潔な評価を1-2文で記載）

## ❌ 問題点
- （問題点を箇条書きで列挙）

## ✅ 改善提案
- （具体的な改善方法を箇条書きで提案）

## 🌟 良い点
- （コードの優れている点を箇条書きで記載）
### CONTENT_END ###

### CODE_START ###
（Original Codeの改善後のコード全文をここに記載。必ずコードを省略しないこと。）
### CODE_END ###
"""

# チャットモード出力フォーマット
CHAT_OUTPUT_FORMAT = """
【回答ガイドライン】
1. 質問の指示（「5行で」「初心者向けに」等）を必ず守ること
2. 「解説」「説明」を求めている → 説明のみを記載
3. 「改善」「修正」を求めている → 説明 + 改善後のコード全文を記載

【出力形式】
### CONTENT_START ###
（質問に対する回答）
### CONTENT_END ###

### CODE_START ###
（改善コードがある場合のみ記載。コードブロック記号は使用しない）
### CODE_END ###
"""


def build_review_prompt(code: str, language: str, perspective: str) -> str:
    """
    レビューモード用プロンプトを生成。

    Args:
        code: レビュー対象のコード
        language: プログラミング言語
        perspective: レビュー観点

    Returns:
        生成されたプロンプト
    """
    instruction = REVIEW_PROMPTS.get(perspective, REVIEW_PROMPTS["overall"])

    return f"""{instruction}

【Original Code】
```{language}
{code}
```

{REVIEW_OUTPUT_FORMAT}"""


def build_chat_prompt(code: str, language: str, user_input: str) -> str:
    """
    チャットモード用プロンプトを生成。

    Args:
        code: 元のコード
        language: プログラミング言語
        user_input: ユーザーの質問

    Returns:
        生成されたプロンプト
    """
    return f"""以下のコードについて、ユーザーからの質問に回答してください。

【ユーザーからの質問】
{user_input}

【Original Code】
```{language}
{code}
```

{CHAT_OUTPUT_FORMAT}"""
