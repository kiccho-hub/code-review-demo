"""
OpenAIサービスのテストスイート。
build_prompt関数のバリデーションロジックを検証する。
"""

import pytest

from app.services.openai_service import build_prompt


def test_build_prompt_review_mode_success():
    """
    レビューモードでプロンプト生成テスト（成功ケース）。

    reviewモードで perspective が指定されている場合、
    適切なプロンプトが生成されることを検証する。
    """
    prompt = build_prompt(
        mode="review",
        code="def add(a, b): return a + b",
        language="python",
        perspective="overall",
    )

    # プロンプトにレビュー観点が含まれることを確認
    assert "総合的にレビューしてください" in prompt
    assert "### CONTENT_START ###" in prompt
    assert "### CODE_END ###" in prompt
    assert "python" in prompt


def test_build_prompt_review_mode_missing_perspective():
    """
    レビューモードでプロンプト生成テスト（perspective欠如）。

    reviewモードで perspective が指定されていない場合、
    ValueErrorが発生することを検証する。
    """
    with pytest.raises(ValueError, match="reviewモードではperspectiveが必須です"):
        build_prompt(
            mode="review", code="const a = 1;", language="javascript", perspective=None
        )


def test_build_prompt_chat_mode_success():
    """
    チャットモードでプロンプト生成テスト（成功ケース）。

    chatモードで user_input が指定されている場合、
    適切なプロンプトが生成されることを検証する。
    """
    prompt = build_prompt(
        mode="chat",
        code="const greeting = 'Hello';",
        language="javascript",
        user_input="このコードを説明してください",
    )

    # プロンプトにユーザー入力が含まれることを確認
    assert "このコードを説明してください" in prompt
    assert "### CONTENT_START ###" in prompt
    assert "javascript" in prompt


def test_build_prompt_chat_mode_missing_user_input():
    """
    チャットモードでプロンプト生成テスト（user_input欠如）。

    chatモードで user_input が指定されていない場合、
    ValueErrorが発生することを検証する。
    """
    with pytest.raises(ValueError, match="chatモードではuser_inputが必須です"):
        build_prompt(
            mode="chat", code="print('test')", language="python", user_input=None
        )


def test_build_prompt_all_perspectives():
    """
    レビューモードの全観点テスト。

    すべてのレビュー観点（overall, security, performance, maintainability, readability）
    でプロンプトが生成できることを検証する。
    """
    perspectives = [
        "overall",
        "security",
        "performance",
        "maintainability",
        "readability",
    ]
    code = "const add = (a, b) => a + b;"
    language = "javascript"

    for perspective in perspectives:
        prompt = build_prompt(
            mode="review", code=code, language=language, perspective=perspective
        )

        # 各観点で適切なプロンプトが生成されることを確認
        assert "### CONTENT_START ###" in prompt
        assert "### CODE_END ###" in prompt
        assert code in prompt
