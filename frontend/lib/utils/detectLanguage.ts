/**
 * プログラミング言語の自動判定ユーティリティ
 * コード内容からキーワードベースで言語を推測する
 *
 * 対応言語:
 * - Python (def, import, class)
 * - JavaScript (function, const, let, var)
 * - TypeScript (interface, type)
 * - Java (public class, private)
 * - Go (func, package)
 * - Rust (fn, struct, impl)
 *
 * @param code - 判定対象のコード文字列
 * @returns 判定されたプログラミング言語（plaintext: 判定不可の場合）
 */
export const detectLanguage = (code: string): string => {
  // 空文字またはホワイトスペースのみの場合はplaintextを返す
  if (!code || code.trim().length === 0) {
    return 'plaintext';
  }

  // 優先度順にキーワードマッチングを実行
  // TypeScriptとJavaScriptは区別するため、TypeScriptを先に判定
  if (/interface\s+\w+|type\s+\w+\s*=/.test(code)) {
    return 'typescript';
  }

  // Python: def, import, class キーワード
  if (/def\s+\w+|import\s+\w+|class\s+\w+/.test(code)) {
    return 'python';
  }

  // JavaScript: function, const, let, var キーワード
  if (/function\s+\w+|const\s+\w+|let\s+\w+|var\s+\w+/.test(code)) {
    return 'javascript';
  }

  // Java: public class, private キーワード
  if (/public\s+class\s+\w+|private\s+(static\s+)?[\w<>]+\s+\w+/.test(code)) {
    return 'java';
  }

  // Go: func, package キーワード
  if (/func\s+\w+|package\s+\w+/.test(code)) {
    return 'go';
  }

  // Rust: fn, struct, impl キーワード
  if (/fn\s+\w+|struct\s+\w+|impl\s+\w+/.test(code)) {
    return 'rust';
  }

  // 判定できない場合はplaintextを返す
  return 'plaintext';
};
